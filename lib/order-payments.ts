import { getSumUp } from '@/lib/sumup'
import type { createServiceClient } from '@/lib/supabase/service'

type Db = ReturnType<typeof createServiceClient>

/**
 * What asking SumUp about an order's payment found:
 *  - paid: SumUp says paid, and the order has just been marked paid
 *  - already: the order was already paid (or further along)
 *  - pending / failed / expired: SumUp's own answer; nothing changes
 *  - not-approved: SumUp says paid but the order is not awaiting payment
 *    (refused, say); left for her to look at
 *  - no-checkout: the order has no SumUp payment link
 *  - error: SumUp could not be asked
 */
export type PaymentCheck =
  | 'paid'
  | 'already'
  | 'pending'
  | 'failed'
  | 'expired'
  | 'not-approved'
  | 'no-checkout'
  | 'error'

const PAST_PAYMENT = new Set(['paid', 'processing', 'sent', 'returned'])

/**
 * Asks SumUp whether an order's payment went through and, if it did, marks
 * the order paid. Only SumUp's own answer counts: a notification or a visit
 * to the confirmation page merely prompts the question.
 *
 * Used by the three ways a payment can come to light: SumUp's notification
 * (/api/webhooks/sumup), the customer arriving back on /order-confirmed,
 * and "Verificar pagamento" in the backoffice. Any of them can find the
 * payment first; the others then answer "already".
 */
export async function confirmSumUpPayment(
  db: Db,
  lookup: { checkoutId?: string | null; orderId?: string | null }
): Promise<{ result: PaymentCheck; orderId?: string }> {
  let checkoutId = lookup.checkoutId ?? null
  if (!checkoutId && lookup.orderId) {
    const { data: order } = await db.from('orders').select('sumup_checkout_id').eq('id', lookup.orderId).maybeSingle()
    checkoutId = order?.sumup_checkout_id ?? null
  }
  if (!checkoutId) return { result: 'no-checkout', orderId: lookup.orderId ?? undefined }

  let checkout
  try {
    checkout = await getSumUp().checkouts.get(checkoutId)
  } catch (err) {
    console.error('SumUp checkout lookup failed:', err)
    return { result: 'error', orderId: lookup.orderId ?? undefined }
  }

  const orderId = checkout.checkout_reference ?? lookup.orderId ?? undefined
  if (!orderId) return { result: 'error' }
  if (checkout.status === 'PENDING') return { result: 'pending', orderId }
  if (checkout.status === 'FAILED') return { result: 'failed', orderId }
  if (checkout.status === 'EXPIRED') return { result: 'expired', orderId }
  if (checkout.status !== 'PAID') return { result: 'error', orderId }

  const transactionId = checkout.transaction_id ?? checkout.transactions?.[0]?.id ?? null
  const now = new Date().toISOString()
  const mark = (fields: Record<string, unknown>) =>
    db
      .from('orders')
      .update({ status: 'paid', sumup_transaction_id: transactionId, updated_at: now, ...fields })
      .eq('id', orderId)
      // Only an order awaiting payment advances, so a late or repeated
      // notification never moves one back.
      .eq('status', 'approved')
      .select('id')

  let { data: updated, error } = await mark({ paid_at: now })
  // Before migrations/2026-11-19-order-statuses.sql there is no paid_at.
  if (error && /paid_at/.test(error.message)) ({ data: updated, error } = await mark({}))
  if (error) {
    console.error('Marking the order paid failed:', error)
    return { result: 'error', orderId }
  }
  if (updated?.length) return { result: 'paid', orderId }

  const { data: order } = await db.from('orders').select('status').eq('id', orderId).maybeSingle()
  return { result: order && PAST_PAYMENT.has(order.status) ? 'already' : 'not-approved', orderId }
}

/**
 * The site's address as SumUp must call it: after the site's own redirects.
 *
 * SumUp posts its notification to the checkout's return_url and does not
 * follow redirects. jafui.store answers with a 308 to www.jafui.store, so
 * every notification sent to the bare domain was lost and no payment was
 * ever marked paid on its own (found 30 Nov 2026). This asks the webhook
 * address once (a GET with nothing in it, which the webhook ignores) and
 * follows any redirect to where it ends. If the site cannot be reached, the
 * address is used as given.
 */
export async function reachableSiteUrl(siteUrl: string): Promise<string> {
  let url = `${siteUrl}/api/webhooks/sumup`
  for (let hop = 0; hop < 3; hop++) {
    try {
      const res = await fetch(url, { method: 'GET', redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(4000) })
      const location = res.status >= 300 && res.status < 400 ? res.headers.get('location') : null
      if (!location) break
      url = new URL(location, url).toString()
    } catch {
      break
    }
  }
  const final = new URL(url)
  return final.pathname.endsWith('/api/webhooks/sumup') ? final.origin : siteUrl
}

/**
 * Puts a returned or cancelled order's pieces back on sale: one more of each variant (or
 * of the product, when it has none), the variant switched back on. Returns
 * how many pieces went back.
 */
export async function putPiecesBackOnSale(
  db: Db,
  items: Array<{ product_id: string | null; variant_id: string | null; quantity: number }>
): Promise<number> {
  let back = 0
  for (const item of items) {
    const qty = Math.max(1, item.quantity || 1)
    const table = item.variant_id ? 'product_variants' : item.product_id ? 'products' : null
    const id = item.variant_id ?? item.product_id
    if (!table || !id) continue // the product was deleted since

    const { data: row } = await db.from(table).select('*').eq('id', id).maybeSingle()
    // A product row without a stock column is from before the stock
    // migration: nothing to give back.
    if (!row || typeof row.stock !== 'number') continue
    const fields = table === 'product_variants' ? { stock: row.stock + qty, is_active: true } : { stock: row.stock + qty }
    const { error } = await db.from(table).update(fields).eq('id', id).eq('stock', row.stock)
    if (error) console.error(`Putting stock back failed (${table} ${id}):`, error)
    else back += qty
  }
  return back
}
