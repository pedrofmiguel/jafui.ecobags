import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getSumUp } from '@/lib/sumup'
import { sendEmail } from '@/lib/resend'
import { approvedEmail, emailText } from '@/lib/email-templates'
import { PAYMENT_WINDOW_HOURS } from '@/lib/orders'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // Auth check via anon client (reads session cookie)
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const shippingFee = typeof body.shippingFee === 'number' && body.shippingFee >= 0
    ? Math.round(body.shippingFee * 100) / 100
    : 0

  // All DB operations via service client (bypasses RLS)
  const supabase = createServiceClient()

  const { data: order } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', id)
    .single()

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.status !== 'pending_approval') {
    return NextResponse.json({ error: 'Order is not pending approval' }, { status: 400 })
  }

  const finalTotal = Math.round((Number(order.total) + shippingFee) * 100) / 100

  // Where SumUp reports the payment and sends the customer back. Must be the
  // site's public address. NEXT_PUBLIC_SITE_URL when set; otherwise the
  // address the order was approved from, which is the live site (it used to
  // fall back to localhost, where SumUp can reach nothing and the customer
  // lands on a page that does not exist).
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin).replace(/\/$/, '')
  if (/localhost|127\.0\.0\.1/.test(siteUrl)) {
    console.warn(`Approving with site address ${siteUrl}: SumUp cannot report this payment back.`)
  }
  const merchantCode = process.env.SUMUP_MERCHANT_CODE
  if (!merchantCode) return NextResponse.json({ error: 'SUMUP_MERCHANT_CODE is not configured' }, { status: 500 })

  // 48 hours to pay, as the checkout and Como Funciona tell customers: the
  // link stops working then, so a piece is not held for days. It used to
  // stay open for 5. The backoffice counts the same hours (paymentDeadline).
  const validUntil = new Date(Date.now() + PAYMENT_WINDOW_HOURS * 60 * 60 * 1000).toISOString()

  try {
    const checkout = await getSumUp().checkouts.create({
      checkout_reference: id,
      amount: finalTotal,
      currency: 'EUR',
      merchant_code: merchantCode,
      description: `Order #${id.slice(0, 8).toUpperCase()} — Jafui Ecobags`,
      redirect_url: `${siteUrl}/order-confirmed?order=${id}`,
      return_url: `${siteUrl}/api/webhooks/sumup`,
      valid_until: validUntil,
      hosted_checkout: { enabled: true },
    })

    if (!checkout.id || !checkout.hosted_checkout_url) {
      throw new Error('SumUp did not return a hosted checkout URL')
    }

    await supabase
      .from('orders')
      .update({
        status: 'approved',
        shipping_fee: shippingFee,
        total: finalTotal,
        sumup_checkout_id: checkout.id,
        sumup_checkout_url: checkout.hosted_checkout_url,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    const { data: settings } = await supabase
      .from('site_settings')
      .select('email_approved_subject, email_approved_body, copy')
      .eq('id', 1)
      .single()

    const subject = settings?.email_approved_subject ?? 'O teu pedido foi aprovado — Jafui Ecobags'
    const bodyText = settings?.email_approved_body ?? 'Boa notícia! O teu pedido foi aprovado. Usa o botão abaixo para concluir o pagamento.'

    try {
      await sendEmail(
        order.customer_email,
        subject,
        approvedEmail({
          customerName: order.customer_name,
          orderId: order.id,
          items: order.items,
          total: finalTotal,
          shippingFee: shippingFee > 0 ? shippingFee : undefined,
          bodyText,
          text: emailText(settings?.copy),
          paymentUrl: checkout.hosted_checkout_url,
        })
      )
    } catch (emailErr) {
      console.error('Approval email failed:', emailErr)
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Approve error:', err)
    return NextResponse.json({ error: 'Não foi possível aprovar a encomenda. Tenta novamente.' }, { status: 500 })
  }
}
