import { NextRequest, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/admin-auth'
import { createServiceClient } from '@/lib/supabase/service'
import { getSumUp } from '@/lib/sumup'
import { sendEmail } from '@/lib/resend'
import { declinedEmail, declinedSubject, emailText, emailSubject, orderLocale } from '@/lib/email-templates'
import { linesInLanguage } from '@/lib/order-email'
import { confirmSumUpPayment, putPiecesBackOnSale } from '@/lib/order-payments'
import { paymentExpired } from '@/lib/orders'

/**
 * Refuses or cancels an order, at any point before it goes out:
 *  - Pendente: refused, the customer is told.
 *  - Aprovada: cancelled, and its payment link closed. When the 24 hours to
 *    pay have passed, the customer is told it was cancelled for that.
 *  - Paga / Em processamento: cancelled and refunded in full through SumUp.
 *    Paid by hand (MB Way, cash...), the money goes back the same way, by
 *    her; the customer is told either way.
 * With `restock`, the order's pieces go back on sale; otherwise they stay
 * sold out, as for a piece that turned out damaged.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // Orders are for admin accounts only (lib/staff.ts).
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { restock } = (await req.json().catch(() => ({}))) as { restock?: boolean }

  // All DB operations via service client (bypasses RLS)
  const supabase = createServiceClient()

  const { data: order } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', id)
    .single()

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  // Once an order has gone out, it can only come back as Devolvida.
  if (!['pending_approval', 'approved', 'paid', 'processing'].includes(order.status)) {
    return NextResponse.json({ error: 'Esta encomenda já não pode ser recusada.' }, { status: 400 })
  }

  // Worked out before the status changes: it depends on it.
  const expired = paymentExpired(order)

  // A paid order is refunded in full before it is cancelled.
  let refund: 'sumup' | 'manual' | null = null
  if (order.status === 'paid' || order.status === 'processing') {
    if (order.paid_manually) {
      refund = 'manual'
    } else {
      // Recorded when the payment was confirmed; asked of SumUp otherwise.
      let transactionId: string | null = order.sumup_transaction_id ?? null
      if (!transactionId && order.sumup_checkout_id) {
        try {
          const checkout = await getSumUp().checkouts.get(order.sumup_checkout_id)
          transactionId = checkout.transaction_id ?? checkout.transactions?.[0]?.id ?? null
        } catch (lookupErr) {
          console.error('SumUp checkout lookup failed:', lookupErr)
        }
      }
      if (transactionId) {
        try {
          await getSumUp().transactions.refund(transactionId)
          refund = 'sumup'
        } catch (refundErr) {
          console.error('SumUp refund failed:', refundErr)
          return NextResponse.json(
            { error: 'O reembolso no SumUp falhou, por isso a encomenda não foi cancelada. Tenta outra vez ou reembolsa no SumUp.' },
            { status: 502 }
          )
        }
      } else {
        // No SumUp payment to refund here: she refunds it herself.
        refund = 'manual'
      }
    }
  }

  // An approved order's payment link must close with it: left open, the
  // customer could still pay for an order that was declined, and SumUp would
  // keep the money while the order stays declined.
  if (order.status === 'approved' && order.sumup_checkout_id) {
    try {
      await getSumUp().checkouts.deactivate(order.sumup_checkout_id)
    } catch (deactivateErr) {
      // SumUp cannot close a link that was already used. Ask it what
      // happened: paid a moment ago (not yet recorded here) needs a refund,
      // which declining a paid order does; expired or failed has nothing
      // left to close.
      const { result } = await confirmSumUpPayment(supabase, { checkoutId: order.sumup_checkout_id, orderId: id })
      if (result === 'paid' || result === 'already') {
        return NextResponse.json(
          { error: 'Esta encomenda acabou de ser paga. Atualiza a página e cancela-a de novo para reembolsar o cliente.' },
          { status: 409 }
        )
      }
      if (result !== 'expired' && result !== 'failed') {
        console.error('Closing the SumUp payment link failed:', deactivateErr)
        return NextResponse.json(
          { error: 'Não foi possível fechar o link de pagamento no SumUp. Tenta novamente.' },
          { status: 502 }
        )
      }
    }
  }

  // Only from the status it was read in, so a double click or a payment
  // landing meanwhile is not overwritten.
  const { data: updated, error: updateError } = await supabase
    .from('orders')
    .update({ status: 'declined', updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', order.status)
    .select('id')

  if (updateError || !updated?.length) {
    if (updateError) console.error('Declining the order failed:', updateError)
    const refunded = refund === 'sumup' ? ' O pagamento já foi reembolsado no SumUp.' : ''
    return NextResponse.json(
      { error: `Não foi possível cancelar a encomenda: atualiza a página e vê em que estado está.${refunded}` },
      { status: updateError ? 500 : 409 }
    )
  }

  // The order took its pieces when it was placed. Back on sale only when she
  // says so: a piece refused because it is damaged must stay sold out.
  const restocked = restock ? await putPiecesBackOnSale(supabase, order.items ?? []) : 0

  // `*`: the older subject and message columns still count (emailText).
  const { data: settings } = await supabase.from('site_settings').select('*').eq('id', 1).single()
  // In the language the customer shopped in (orders.locale).
  const locale = orderLocale(order)
  const text = emailText(settings, locale)

  try {
    await sendEmail(
      order.customer_email,
      emailSubject(declinedSubject(text, expired), order.id, order.customer_name),
      declinedEmail({
        customerName: order.customer_name,
        orderId: order.id,
        items: await linesInLanguage(supabase, order.items, locale),
        locale,
        total: Number(order.total),
        shippingFee: Number(order.shipping_fee) > 0 ? Number(order.shipping_fee) : undefined,
        discount: Number(order.discount_amount) > 0 ? Number(order.discount_amount) : undefined,
        expired,
        refund,
        text,
      })
    )
  } catch (emailErr) {
    console.error('Decline email failed:', emailErr)
  }

  return NextResponse.json({ ok: true, refund, restocked })
}
