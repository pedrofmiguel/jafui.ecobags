import { NextRequest, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/admin-auth'
import { createServiceClient } from '@/lib/supabase/service'
import { sendEmail } from '@/lib/resend'
import { sentEmail, emailText, emailSubject, orderLocale } from '@/lib/email-templates'
import { pickupChoiceFrom } from '@/lib/market-days'
import { linesInLanguage } from '@/lib/order-email'

/**
 * Paga / Em processamento → Enviada (or Entregue, in hand). A posted order may
 * come with its `trackingNumber`: kept on the order and put in the email.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { trackingNumber } = (await req.json().catch(() => ({}))) as { trackingNumber?: unknown }
  const tracking = typeof trackingNumber === 'string' ? trackingNumber.trim().slice(0, 80) : ''

  // Orders are for admin accounts only (lib/staff.ts).
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const supabase = createServiceClient()

  const { data: order } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', id)
    .single()

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  // Normally from Em processamento. Straight from Paga too, so a skipped
  // step never leaves an order impossible to send.
  if (order.status !== 'processing' && order.status !== 'paid') {
    return NextResponse.json(
      { error: 'Só encomendas pagas ou em processamento podem ser marcadas como enviadas.' },
      { status: 400 }
    )
  }

  // Guarded on status so a double-click can't send the email twice.
  const { data: updated, error: updateError } = await supabase
    .from('orders')
    .update({
      status: 'sent',
      sent_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      // Only when there is one, so marking as sent still works before the
      // order-tracking migration has run.
      ...(tracking ? { tracking_number: tracking } : {}),
    })
    .eq('id', id)
    .in('status', ['paid', 'processing'])
    .select('id')

  if (updateError) {
    console.error('Ship update failed:', updateError)
    const missing = /tracking_number/.test(updateError.message)
    return NextResponse.json(
      {
        error: missing
          ? 'Falta correr a migração supabase/migrations/2026-11-24-order-tracking.sql na base de dados. Até lá, marca como enviada sem o número de seguimento.'
          : 'Não foi possível atualizar a encomenda.',
      },
      { status: 500 }
    )
  }
  if (!updated || updated.length === 0) {
    return NextResponse.json({ error: 'A encomenda já não estava pendente de envio.' }, { status: 409 })
  }

  // `*`: the older subject and message columns still count (emailText).
  const { data: settings } = await supabase.from('site_settings').select('*').eq('id', 1).single()
  // In the language the customer shopped in (orders.locale).
  const locale = orderLocale(order)
  const text = emailText(settings, locale)

  const isMail = order.shipping_method === 'mail'

  try {
    await sendEmail(
      order.customer_email,
      emailSubject(text.sentSubject, order.id, order.customer_name),
      sentEmail({
        customerName: order.customer_name,
        orderId: order.id,
        items: await linesInLanguage(supabase, order.items, locale),
        pickup: pickupChoiceFrom(order.pickup_market),
        locale,
        total: Number(order.total),
        shippingFee: Number(order.shipping_fee) > 0 ? Number(order.shipping_fee) : undefined,
        discount: Number(order.discount_amount) > 0 ? Number(order.discount_amount) : undefined,
        text,
        isMail,
        trackingNumber: tracking || null,
      })
    )
  } catch (emailErr) {
    // The order is already marked sent — don't fail the request over the email.
    console.error('Dispatch email failed:', emailErr)
  }

  return NextResponse.json({ ok: true })
}
