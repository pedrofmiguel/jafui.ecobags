import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getSumUp } from '@/lib/sumup'
import { sendEmail } from '@/lib/resend'
import { declinedEmail, emailText } from '@/lib/email-templates'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // Auth check via anon client (reads session cookie)
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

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

  // If the order was already paid through SumUp, refund it in full before declining
  if ((order.status === 'paid' || order.status === 'processing') && order.sumup_transaction_id) {
    try {
      await getSumUp().transactions.refund(order.sumup_transaction_id)
    } catch (refundErr) {
      console.error('SumUp refund failed:', refundErr)
      return NextResponse.json({ error: `Refund failed: ${String(refundErr)}` }, { status: 500 })
    }
  }

  // Stock is left as it is. The order took its pieces when it was placed,
  // so a piece that was the last one is already sold out and stays so; the
  // atelier puts it back on sale by raising its stock in the product. This
  // used to switch the variants off as well, which also hid any pieces of
  // them still left.

  await supabase
    .from('orders')
    .update({ status: 'declined', updated_at: new Date().toISOString() })
    .eq('id', id)

  const { data: settings } = await supabase
    .from('site_settings')
    .select('email_declined_subject, email_declined_body, copy')
    .eq('id', 1)
    .single()

  const subject = settings?.email_declined_subject ?? 'Atualização sobre o teu pedido — Jafui Ecobags'
  const bodyText = settings?.email_declined_body ?? 'Lamentamos, mas não nos foi possível satisfazer o teu pedido neste momento devido à disponibilidade de stock.'

  try {
    await sendEmail(
      order.customer_email,
      subject,
      declinedEmail({
        customerName: order.customer_name,
        orderId: order.id,
        items: order.items,
        total: Number(order.total),
        bodyText,
        text: emailText(settings?.copy),
      })
    )
  } catch (emailErr) {
    console.error('Decline email failed:', emailErr)
  }

  return NextResponse.json({ ok: true })
}
