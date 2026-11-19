import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { sendEmail } from '@/lib/resend'
import { sentEmail, emailText } from '@/lib/email-templates'

const DEFAULT_SUBJECT = 'A tua encomenda seguiu viagem — Jafui Ecobags'
const DEFAULT_BODY =
  'A tua encomenda já saiu do atelier! Vais recebê-la em breve.'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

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
    })
    .eq('id', id)
    .in('status', ['paid', 'processing'])
    .select('id')

  if (updateError) {
    console.error('Ship update failed:', updateError)
    return NextResponse.json({ error: 'Não foi possível atualizar a encomenda.' }, { status: 500 })
  }
  if (!updated || updated.length === 0) {
    return NextResponse.json({ error: 'A encomenda já não estava pendente de envio.' }, { status: 409 })
  }

  const { data: settings } = await supabase
    .from('site_settings')
    .select('email_sent_subject, email_sent_body, copy')
    .eq('id', 1)
    .single()

  const isMail = order.shipping_method === 'mail'

  try {
    await sendEmail(
      order.customer_email,
      settings?.email_sent_subject ?? DEFAULT_SUBJECT,
      sentEmail({
        customerName: order.customer_name,
        orderId: order.id,
        items: order.items,
        total: Number(order.total),
        shippingFee: Number(order.shipping_fee) > 0 ? Number(order.shipping_fee) : undefined,
        bodyText: settings?.email_sent_body ?? DEFAULT_BODY,
        text: emailText(settings?.copy),
        isMail,
      })
    )
  } catch (emailErr) {
    // The order is already marked sent — don't fail the request over the email.
    console.error('Dispatch email failed:', emailErr)
  }

  return NextResponse.json({ ok: true })
}
