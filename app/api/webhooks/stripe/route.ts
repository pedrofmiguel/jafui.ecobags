import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createClient } from '@/lib/supabase/server'
import Stripe from 'stripe'

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET)
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const supabase = await createClient()

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object as Stripe.PaymentIntent
    const orderId = intent.metadata?.order_id
    if (orderId) {
      const { data: order } = await supabase
        .from('orders')
        .select('stripe_card_session_id')
        .eq('id', orderId)
        .single()

      await supabase
        .from('orders')
        .update({ status: 'paid', updated_at: new Date().toISOString() })
        .eq('id', orderId)

      // Expire the card session if it exists
      if (order?.stripe_card_session_id) {
        try {
          await stripe.checkout.sessions.expire(order.stripe_card_session_id)
        } catch {
          // Session may already be expired
        }
      }
    }
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const orderId = session.metadata?.order_id
    if (orderId) {
      const { data: order } = await supabase
        .from('orders')
        .select('stripe_multibanco_intent_id')
        .eq('id', orderId)
        .single()

      await supabase
        .from('orders')
        .update({ status: 'paid', updated_at: new Date().toISOString() })
        .eq('id', orderId)

      // Cancel the Multibanco intent if it exists
      if (order?.stripe_multibanco_intent_id) {
        try {
          await stripe.paymentIntents.cancel(order.stripe_multibanco_intent_id)
        } catch {
          // Intent may already be cancelled
        }
      }
    }
  }

  return NextResponse.json({ received: true })
}
