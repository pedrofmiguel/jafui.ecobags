import { NextRequest, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/admin-auth'
import { createServiceClient } from '@/lib/supabase/service'
import { getSumUp } from '@/lib/sumup'
import { sendEmail } from '@/lib/resend'
import { approvedEmail, emailText, emailSubject, orderLocale } from '@/lib/email-templates'
import { pickupChoiceFrom } from '@/lib/market-days'
import { changesInLanguage, linesInLanguage } from '@/lib/order-email'
import { itemChangesFrom } from '@/lib/order-changes'
import { PAYMENT_WINDOW_HOURS } from '@/lib/orders'
import { reachableSiteUrl } from '@/lib/order-payments'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // Orders are for admin accounts only (lib/staff.ts).
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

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
  // lands on a page that does not exist). Taken past the site's own
  // redirects, which SumUp does not follow (jafui.store → www.jafui.store).
  const siteUrl = await reachableSiteUrl((process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin).replace(/\/$/, ''))
  if (/localhost|127\.0\.0\.1/.test(siteUrl)) {
    console.warn(`Approving with site address ${siteUrl}: SumUp cannot report this payment back.`)
  }
  const merchantCode = process.env.SUMUP_MERCHANT_CODE
  if (!merchantCode) return NextResponse.json({ error: 'SUMUP_MERCHANT_CODE is not configured' }, { status: 500 })

  // 24 hours to pay, as the checkout and Como Funciona tell customers: the
  // link stops working then, so a piece is not held for days. It used to
  // stay open for 5 days, then 48 hours. The backoffice counts the same
  // hours (paymentDeadline).
  const validUntil = new Date(Date.now() + PAYMENT_WINDOW_HOURS * 60 * 60 * 1000).toISOString()

  try {
    const checkout = await getSumUp().checkouts.create({
      checkout_reference: id,
      amount: finalTotal,
      currency: 'EUR',
      merchant_code: merchantCode,
      description: `Order #${id.slice(0, 8).toUpperCase()} | Jafui Ecobags`,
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

    // `*`: the older subject and message columns still count (emailText).
    const { data: settings } = await supabase.from('site_settings').select('*').eq('id', 1).single()
    // In the language the customer shopped in (orders.locale).
  const locale = orderLocale(order)
  const text = emailText(settings, locale)

    try {
      await sendEmail(
        order.customer_email,
        emailSubject(text.approvedSubject, order.id, order.customer_name),
        approvedEmail({
          customerName: order.customer_name,
          orderId: order.id,
          items: await linesInLanguage(supabase, order.items, locale),
          pickup: pickupChoiceFrom(order.pickup_market),
          changes: await changesInLanguage(supabase, itemChangesFrom(order.item_changes), locale),
          locale,
          total: finalTotal,
          shippingFee: shippingFee > 0 ? shippingFee : undefined,
          discount: Number(order.discount_amount) > 0 ? Number(order.discount_amount) : undefined,
          text,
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
