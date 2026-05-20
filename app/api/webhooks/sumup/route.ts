import { NextRequest, NextResponse } from 'next/server'
import { getSumUp } from '@/lib/sumup'
import { createServiceClient } from '@/lib/supabase/service'

// SumUp calls this URL (return_url) when a checkout status changes.
// We verify the checkout status via the API before marking anything paid.
async function handleNotification(req: NextRequest) {
  // SumUp may POST JSON or redirect with query params — handle both
  let checkoutId: string | null = req.nextUrl.searchParams.get('id') ?? null
  let checkoutRef: string | null = req.nextUrl.searchParams.get('checkout_reference') ?? null

  try {
    const body = await req.json() as Record<string, unknown>
    if (!checkoutId && body.id) checkoutId = String(body.id)
    if (!checkoutRef && body.checkout_reference) checkoutRef = String(body.checkout_reference)
  } catch {
    // Body may be empty for GET redirects — that's fine
  }

  if (!checkoutId && !checkoutRef) {
    return NextResponse.json({ received: true })
  }

  try {
    const sumup = getSumUp()

    // Fetch the checkout from SumUp to verify status (don't trust the payload alone)
    let checkout
    if (checkoutId) {
      checkout = await sumup.checkouts.get(checkoutId)
    } else {
      const list = await sumup.checkouts.list({ checkout_reference: checkoutRef! })
      checkout = list[0]
    }

    if (!checkout || checkout.status !== 'PAID') {
      return NextResponse.json({ received: true })
    }

    const orderId = checkout.checkout_reference
    if (!orderId) return NextResponse.json({ received: true })

    // transaction_id lives on CheckoutSuccess — access via the transactions array as fallback
    const transactionId =
      (checkout as { transaction_id?: string }).transaction_id ??
      checkout.transactions?.[0]?.id ??
      null

    const supabase = createServiceClient()
    await supabase
      .from('orders')
      .update({
        status: 'paid',
        sumup_transaction_id: transactionId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .eq('status', 'approved') // guard: only advance if currently approved

  } catch (err) {
    console.error('SumUp webhook error:', err)
  }

  return NextResponse.json({ received: true })
}

export async function POST(req: NextRequest) { return handleNotification(req) }
export async function GET(req: NextRequest) { return handleNotification(req) }
