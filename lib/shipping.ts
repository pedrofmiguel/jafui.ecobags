import type { CartItem, ShippingRate } from '@/types'
import { HOME_ZONE } from '@/lib/shipping-zones'

/**
 * Used when a product has no category assigned, so checkout maths never
 * produces NaN. Roughly a mid-range item (Tambor / Totebag).
 */
export const DEFAULT_ITEM_WEIGHT_G = 200

/** Envelope / box / padding added once per order. Overridden by site_settings. */
export const DEFAULT_PACKAGING_WEIGHT_G = 50

export interface WeighedItem {
  quantity: number
  weight_g?: number | null
}

/** Total grams for a cart, including packaging overhead. */
export function cartWeightGrams(
  items: WeighedItem[],
  packagingWeightG: number = DEFAULT_PACKAGING_WEIGHT_G
): number {
  const itemsWeight = items.reduce((sum, item) => {
    const unit = typeof item.weight_g === 'number' && item.weight_g > 0
      ? item.weight_g
      : DEFAULT_ITEM_WEIGHT_G
    return sum + unit * item.quantity
  }, 0)

  return itemsWeight + (items.length > 0 ? packagingWeightG : 0)
}

/**
 * Finds the cheapest bracket that covers `weightG`.
 * Returns null when the weight exceeds every bracket — the caller should then
 * fall back to a manual quote rather than guessing.
 */
export function rateForWeight(
  weightG: number,
  rates: ShippingRate[]
): ShippingRate | null {
  const sorted = [...rates].sort((a, b) => a.max_weight_g - b.max_weight_g)
  return sorted.find((r) => weightG <= r.max_weight_g) ?? null
}

/**
 * One zone's brackets (lib/shipping-zones.ts). No zone, no brackets: the
 * destination has no automatic price. Rows from before zones existed have
 * none of their own, and were mainland Portugal's.
 */
export function ratesForZone(rates: ShippingRate[], zone: string | null): ShippingRate[] {
  if (!zone) return []
  return rates.filter((r) => (r.zone ?? HOME_ZONE) === zone)
}

export interface ShippingEstimate {
  weightG: number
  price: number | null
  /** True when the weight is above the heaviest configured bracket. */
  overweight: boolean
  /** True when the destination has no brackets at all: priced by hand. */
  unpriced: boolean
}

/** `rates` are the destination zone's: see ratesForZone(). */
export function estimateShipping(
  items: WeighedItem[],
  rates: ShippingRate[],
  packagingWeightG: number = DEFAULT_PACKAGING_WEIGHT_G
): ShippingEstimate {
  const weightG = cartWeightGrams(items, packagingWeightG)
  if (items.length === 0) return { weightG: 0, price: 0, overweight: false, unpriced: false }
  if (rates.length === 0) return { weightG, price: null, overweight: false, unpriced: true }

  const rate = rateForWeight(weightG, rates)
  if (!rate) return { weightG, price: null, overweight: true, unpriced: false }

  return { weightG, price: Number(rate.price), overweight: false, unpriced: false }
}

/** "1,25 kg" / "840 g" — for display next to the estimate. */
export function formatWeight(grams: number): string {
  if (grams >= 1000) return `${(grams / 1000).toFixed(2).replace('.', ',')} kg`
  return `${Math.round(grams)} g`
}

/** Cart item shape → the minimal shape the calculator needs. */
export function toWeighedItems(items: CartItem[]): WeighedItem[] {
  return items.map((i) => ({ quantity: i.quantity, weight_g: i.weight_g }))
}
