import type { Coupon, OrderItem } from '@/types'
import { couponDiscount } from '@/lib/coupons'

/**
 * Changing a pending order's pieces before approving it (client, 9 Dec
 * 2026): when a piece turns out to be gone, she talks to the customer, then
 * takes it off the order or swaps it for another, and approves the rest. The
 * order's lines (order_items) are always what is being bought; what changed
 * is kept beside them, on orders.item_changes, for the approval email and
 * the backoffice.
 */

/** A line of an order as it was: enough to name it, price it and find it again. */
export interface ItemSnapshot {
  product_id: string | null
  variant_id: string | null
  product_name: string
  variant_label: string | null
  variant_value: string | null
  price: number
  quantity: number
  image: string | null
}

export type ItemChange =
  /** Taken off the order. `restocked`: put back on sale as she did it. */
  | { kind: 'removed'; item: ItemSnapshot; restocked: boolean; at: string }
  /** Swapped for another piece. */
  | { kind: 'replaced'; item: ItemSnapshot; by: ItemSnapshot; restocked: boolean; at: string }

/** The migration that adds orders.item_changes; without it, a pending order's pieces cannot be changed. */
export const ITEM_CHANGES_MIGRATION = 'supabase/migrations/2026-12-09-order-item-changes.sql'

export function snapshotOf(item: Pick<OrderItem, keyof ItemSnapshot>): ItemSnapshot {
  return {
    product_id: item.product_id ?? null,
    variant_id: item.variant_id ?? null,
    product_name: item.product_name,
    variant_label: item.variant_label ?? null,
    variant_value: item.variant_value ?? null,
    price: Number(item.price),
    quantity: Number(item.quantity) || 1,
    image: item.image ?? null,
  }
}

const isSnapshot = (v: unknown): v is ItemSnapshot =>
  !!v && typeof v === 'object' && typeof (v as ItemSnapshot).product_name === 'string'

/** The changes an order holds, as far as they make sense; none on an order from before the column. */
export function itemChangesFrom(value: unknown): ItemChange[] {
  if (!Array.isArray(value)) return []
  return value.filter((c): c is ItemChange => {
    if (!c || typeof c !== 'object' || !isSnapshot(c.item)) return false
    return c.kind === 'removed' || (c.kind === 'replaced' && isSnapshot(c.by))
  })
}

/** "Bolsa cintura pequena (Azul-marinho)". */
export function pieceName(item: Pick<ItemSnapshot, 'product_name' | 'variant_value'>): string {
  return item.variant_value ? `${item.product_name} (${item.variant_value})` : item.product_name
}

const cents = (n: number) => Math.round(n * 100) / 100

/**
 * An order's money once its pieces have changed: the new subtotal, and the
 * coupon's discount on it. The coupon stays: a piece the shop could not
 * deliver should not cost the customer the discount, so its minimum, expiry
 * and uses are not asked again, only its percentage or amount applied to the
 * new subtotal. A coupon deleted since keeps the discount it gave, up to the
 * new subtotal.
 */
export function totalsFor(
  lines: Array<Pick<ItemSnapshot, 'price' | 'quantity'>>,
  coupon: Pick<Coupon, 'discount_type' | 'discount_value'> | null,
  hadCoupon: boolean,
  previousDiscount: number
): { subtotal: number; discount: number; total: number } {
  const subtotal = cents(lines.reduce((sum, l) => sum + Number(l.price) * (Number(l.quantity) || 1), 0))
  const discount = !hadCoupon ? 0 : coupon ? couponDiscount(coupon, subtotal) : cents(Math.min(previousDiscount, subtotal))
  return { subtotal, discount, total: cents(subtotal - discount) }
}
