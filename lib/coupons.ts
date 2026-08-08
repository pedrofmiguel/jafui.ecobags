import type { Coupon } from '@/types'

export interface CouponCheck {
  valid: boolean
  /** Amount to subtract from the product subtotal, in euros. */
  discount: number
  /** Customer-facing reason, in Portuguese. */
  message: string
}

/** Codes are stored and compared uppercase so "verao10" matches "VERAO10". */
export function normalizeCode(code: string): string {
  return code.trim().toUpperCase()
}

/**
 * The single source of truth for whether a coupon applies. Used by the
 * checkout preview endpoint *and* again when the order is actually created,
 * so a tampered client can never grant itself a discount.
 *
 * Discounts apply to the product subtotal only — never to shipping.
 */
export function checkCoupon(
  coupon: Coupon | null,
  subtotal: number,
  now: Date = new Date()
): CouponCheck {
  if (!coupon) {
    return { valid: false, discount: 0, message: 'Cupão inválido.' }
  }

  if (!coupon.is_active) {
    return { valid: false, discount: 0, message: 'Este cupão já não está ativo.' }
  }

  if (coupon.expires_at && new Date(coupon.expires_at) < now) {
    return { valid: false, discount: 0, message: 'Este cupão expirou.' }
  }

  if (coupon.max_uses != null && coupon.used_count >= coupon.max_uses) {
    return { valid: false, discount: 0, message: 'Este cupão atingiu o limite de utilizações.' }
  }

  if (subtotal < Number(coupon.min_order_total)) {
    return {
      valid: false,
      discount: 0,
      message: `Este cupão exige um mínimo de €${Number(coupon.min_order_total).toFixed(2)}.`,
    }
  }

  const raw =
    coupon.discount_type === 'percent'
      ? (subtotal * Number(coupon.discount_value)) / 100
      : Number(coupon.discount_value)

  // Never discount below zero — a €20 fixed coupon on a €15 cart gives €15 off.
  const discount = Math.min(Math.round(raw * 100) / 100, subtotal)

  return {
    valid: true,
    discount,
    message:
      coupon.discount_type === 'percent'
        ? `Cupão aplicado — ${Number(coupon.discount_value)}% de desconto.`
        : `Cupão aplicado — €${Number(coupon.discount_value).toFixed(2)} de desconto.`,
  }
}

/** "20%" / "€5,00" — for admin listings. */
export function formatDiscount(coupon: Pick<Coupon, 'discount_type' | 'discount_value'>): string {
  return coupon.discount_type === 'percent'
    ? `${Number(coupon.discount_value)}%`
    : `€${Number(coupon.discount_value).toFixed(2)}`
}
