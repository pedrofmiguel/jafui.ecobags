import type { Product, ProductVariant } from '@/types'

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
 * Whether this product is a categoria.
 *
 * The flag wins. The child-count fallback keeps rows written before the flag
 * existed working, and is the reason the backfill in the migration is not
 * load-bearing.
 */
export function isCategory(product: Product): boolean {
  if (product.is_category) return true
  return (product.children?.length ?? 0) > 0
}

/**
 * Whether the add-to-cart should render. A categoria can opt out of being
 * sold directly, in which case its page only lists what is underneath it.
 */
export function isBuyable(product: Product): boolean {
  if (!isCategory(product)) return true
  return product.sells_directly !== false
}

/**
 * Headline price for a categoria: the cheapest thing a shopper can actually
 * buy on it. Falls back to the categoria's own price when it sells directly
 * but has no children cheaper than itself.
 */
export function priceFrom(product: Product): number {
  const candidates = (product.children ?? [])
    .filter((c) => c.is_active)
    .map((c) => c.price)
  if (isBuyable(product)) candidates.push(product.price)
  return candidates.length ? Math.min(...candidates) : product.price
}
