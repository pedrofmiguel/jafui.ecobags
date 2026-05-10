import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'
import { sendEmail } from '@/lib/resend'
import { approvedEmail } from '@/lib/email-templates'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const supabase = await createClient()

  // Must be authenticated admin
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Fetch order + items
  const { data: order } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', id)
    .single()

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.status !== 'pending_approval') {
    return NextResponse.json({ error: 'Order is not pending approval' }, { status: 400 })
  }

  const amountCents = Math.round(Number(order.total) * 100)
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

  try {
    // 1. Create Multibanco PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency: 'eur',
      payment_method_types: ['multibanco'],
      metadata: { order_id: id },
    })

    const confirmedIntent = await stripe.paymentIntents.confirm(paymentIntent.id, {
      payment_method: {
        type: 'multibanco',
        multibanco: { email: order.customer_email },
      },
    } as Parameters<typeof stripe.paymentIntents.confirm>[1])

    const mbDetails = (confirmedIntent.next_action as {
      multibanco_display_details?: {
        entity: string
        reference: string
        expires_at: number
      }
    })?.multibanco_display_details

    if (!mbDetails) {
      throw new Error('Multibanco details not returned by Stripe')
    }

    const expiresAt = new Date(mbDetails.expires_at * 1000).toISOString()
    const expiresFormatted = new Date(mbDetails.expires_at * 1000).toLocaleDateString('pt-PT', {
      day: '2-digit', month: 'long', year: 'numeric',
    })

    // 2. Create Card Checkout Session
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: (order.items as Array<{ product_name: string; variant_value?: string; price: number; quantity: number }>).map((item) => ({
        price_data: {
          currency: 'eur',
          unit_amount: Math.round(Number(item.price) * 100),
          product_data: {
            name: item.product_name + (item.variant_value ? ` — ${item.variant_value}` : ''),
          },
        },
        quantity: item.quantity,
      })),
      success_url: `${siteUrl}/order-confirmed?order=${id}`,
      cancel_url: `${siteUrl}/`,
      metadata: { order_id: id },
      customer_email: order.customer_email,
    })

    // 3. Update order
    await supabase
      .from('orders')
      .update({
        status: 'approved',
        stripe_multibanco_intent_id: confirmedIntent.id,
        stripe_multibanco_entity: mbDetails.entity,
        stripe_multibanco_reference: mbDetails.reference,
        stripe_multibanco_expires_at: expiresAt,
        stripe_card_session_id: session.id,
        stripe_card_url: session.url,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    // 4. Send approval email
    const { data: settings } = await supabase
      .from('site_settings')
      .select('email_approved_subject, email_approved_body')
      .eq('id', 1)
      .single()

    const subject = settings?.email_approved_subject ?? 'Your order is approved — here\'s how to pay'
    const bodyText = settings?.email_approved_body ?? 'Great news! Your order has been approved.'

    await sendEmail(
      order.customer_email,
      subject,
      approvedEmail({
        customerName: order.customer_name,
        orderId: order.id,
        items: order.items,
        total: Number(order.total),
        bodyText,
        multibancoEntity: mbDetails.entity,
        multibancoReference: mbDetails.reference,
        multibancoExpires: expiresFormatted,
        cardUrl: session.url!,
      })
    )

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Approve error:', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
