import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { confirmSumUpPayment } from '@/lib/order-payments'

/**
 * SumUp calls this (the checkout's return_url) when a checkout's status
 * changes, with a JSON body of { event_type, id }. The body is only a
 * prompt: confirmSumUpPayment() asks SumUp for the checkout itself before
 * anything is marked paid.
 *
 * For SumUp to reach it, NEXT_PUBLIC_SITE_URL must be the site's public
 * address when the order is approved, and the deployment must not sit
 * behind Vercel's Deployment Protection. If either fails, the customer's
 * return to /order-confirmed and "Verificar pagamento" in the backoffice
 * still find the payment.
 */
async function handleNotification(req: NextRequest) {
  // SumUp may POST JSON or redirect with query params — handle both
  let checkoutId: string | null = req.nextUrl.searchParams.get('id') ?? null
  let checkoutRef: string | null = req.nextUrl.searchParams.get('checkout_reference') ?? null

  try {
    const body = (await req.json()) as Record<string, unknown>
    if (!checkoutId && body.id) checkoutId = String(body.id)
    if (!checkoutRef && body.checkout_reference) checkoutRef = String(body.checkout_reference)
  } catch {
    // Body may be empty for GET redirects — that's fine
  }

  if (checkoutId || checkoutRef) {
    try {
      // The checkout reference is the order's id.
      const { result, orderId } = await confirmSumUpPayment(createServiceClient(), {
        checkoutId,
        orderId: checkoutRef,
      })
      if (result === 'not-approved' || result === 'error') {
        console.warn(`SumUp notification for order ${orderId ?? '?'}: ${result}`)
      }
    } catch (err) {
      console.error('SumUp webhook error:', err)
    }
  }

  // Always 200: SumUp retries otherwise, and there is nothing it could fix.
  return NextResponse.json({ received: true })
}

export async function POST(req: NextRequest) {
  return handleNotification(req)
}
export async function GET(req: NextRequest) {
  return handleNotification(req)
}
