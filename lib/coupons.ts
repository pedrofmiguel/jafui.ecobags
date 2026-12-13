import type { Coupon } from '@/types'
import type { Locale } from '@/lib/i18n/dictionaries'
import { formatPrice } from '@/lib/format'

/**
 * Which answer it is. The checkout words it from the dictionary (checkout.
 * couponApplied, couponExpired, ...), so it is editable in Textos and
 * follows the visitor's language.
 */
export type CouponCode = 'applied' | 'invalid' | 'inactive' | 'expired' | 'usedUp' | 'minimum'

export interface CouponCheck {
  valid: boolean
  /** Amount to subtract from the product subtotal, in euros. */
  discount: number
  code: CouponCode
  /** The figure the answer quotes, already formatted: "10%", "€5.00", the minimum. */
  amount?: string
  /** The same answer in Portuguese, for logs and anything without the dictionary. */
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
  now: Date = new Date(),
  locale: Locale = 'pt'
): CouponCheck {
  if (!coupon) {
    return { valid: false, discount: 0, code: 'invalid', message: 'Cupão inválido.' }
  }

  if (!coupon.is_active) {
    return { valid: false, discount: 0, code: 'inactive', message: 'Este cupão já não está ativo.' }
  }

  if (coupon.expires_at && new Date(coupon.expires_at) < now) {
    return { valid: false, discount: 0, code: 'expired', message: 'Este cupão expirou.' }
  }

  if (coupon.max_uses != null && coupon.used_count >= coupon.max_uses) {
    return { valid: false, discount: 0, code: 'usedUp', message: 'Este cupão atingiu o limite de utilizações.' }
  }

  if (subtotal < Number(coupon.min_order_total)) {
    const min = formatPrice(coupon.min_order_total, locale)
    return {
      valid: false,
      discount: 0,
      code: 'minimum',
      amount: min,
      message: `Este cupão exige um mínimo de ${min}.`,
    }
  }

  const discount = couponDiscount(coupon, subtotal)

  const amount = formatDiscount(coupon, locale)
  return {
    valid: true,
    discount,
    code: 'applied',
    amount,
    message: `Cupão aplicado: ${amount} de desconto.`,
  }
}

/**
 * What a coupon takes off a subtotal: its percentage of it, or its amount.
 * Never below zero: a 20 € fixed coupon on a 15 € cart gives 15 € off. Also
 * used when she changes a pending order's pieces (lib/order-changes.ts).
 */
export function couponDiscount(coupon: Pick<Coupon, 'discount_type' | 'discount_value'>, subtotal: number): number {
  const raw =
    coupon.discount_type === 'percent'
      ? (subtotal * Number(coupon.discount_value)) / 100
      : Number(coupon.discount_value)
  return Math.min(Math.round(raw * 100) / 100, subtotal)
}

/** "20%" / "5,00 €" — for admin listings and the checkout's coupon answer. */
export function formatDiscount(
  coupon: Pick<Coupon, 'discount_type' | 'discount_value'>,
  locale: Locale = 'pt'
): string {
  return coupon.discount_type === 'percent'
    ? `${Number(coupon.discount_value)}%`
    : formatPrice(coupon.discount_value, locale)
}
