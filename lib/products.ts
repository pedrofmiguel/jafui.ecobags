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
