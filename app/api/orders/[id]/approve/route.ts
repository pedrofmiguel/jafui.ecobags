import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
// import { getStripe } from '@/lib/stripe'
// import { sendEmail } from '@/lib/resend'
// import { approvedEmail } from '@/lib/email-templates'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: order } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', id)
    .single()

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.status !== 'pending_approval') {
    return NextResponse.json({ error: 'Order is not pending approval' }, { status: 400 })
  }

  // TODO: Stripe integration (Multibanco + card session) is disabled until configured
  // const stripe = getStripe()
  // const amountCents = Math.round(Number(order.total) * 100)
  // const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
  // ... paymentIntent, checkout session creation ...

  await supabase
    .from('orders')
    .update({ status: 'approved', updated_at: new Date().toISOString() })
    .eq('id', id)

  // TODO: send approval email once Stripe is configured

  return NextResponse.json({ ok: true })
}
