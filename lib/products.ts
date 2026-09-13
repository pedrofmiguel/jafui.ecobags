import type { ProductVariant } from '@/types'
import type { Product } from '@/types'

/**
 * A variant's gallery, tolerating rows written before galleries existed.
 *
 * `images` is authoritative; the singular `image` is only consulted when it
 * is empty, so a variant edited since the migration never resurrects an old
 * photo it no longer lists.
 */
export function variantImages(variant: ProductVariant): string[] {
  if (variant.images?.length) return variant.images
  return variant.image ? [variant.image] : []
}

/** The gallery to show for a product, swapping in the variant's when it has one. */
export function galleryFor(
  product: Product,
  variant: ProductVariant | null
): string[] {
  const own = variant ? variantImages(variant) : []
  return own.length ? own : product.images
}

/**
 * Cheapest active product in a coleção, for the "desde €X" on its card.
 *
 * Null when the coleção is empty, which is the caller's cue that there is
 * nothing to show a price for — a coleção has no price of its own, because
 * it is never sold.
 */
export function priceFrom(products: Array<{ price: number; is_active: boolean }>): number | null {
  const prices = products.filter((p) => p.is_active).map((p) => p.price)
  return prices.length ? Math.min(...prices) : null
}
