import { NextRequest, NextResponse } from 'next/server'
// import { getStripe } from '@/lib/stripe'
// import { createClient } from '@/lib/supabase/server'
// import Stripe from 'stripe'

// TODO: Stripe webhook handler disabled until Stripe is configured
// Uncomment and implement once STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are set

export async function POST(req: NextRequest) {
  void req
  return NextResponse.json({ received: true })
}
