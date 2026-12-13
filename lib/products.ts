import type { ProductVariant } from '@/types'
import type { Product } from '@/types'
import type { Locale } from '@/lib/i18n/dictionaries'

/**
 * A product's name in the site's language: the English one when it has one,
 * the Portuguese otherwise. Works on a product, a cart line or a saved
 * favourite alike; lines saved before English names existed have none and
 * show the Portuguese.
 */
export function productName(item: { name: string; name_en?: string | null }, locale: Locale): string {
  return locale === 'en' && item.name_en?.trim() ? item.name_en.trim() : item.name
}

/**
 * A product's description in the site's language, by the same rule as its
 * name: the English one when it has one, the Portuguese otherwise.
 */
export function productDescription(
  product: { description?: string | null; description_en?: string | null },
  locale: Locale
): string {
  const english = product.description_en?.trim()
  return locale === 'en' && english ? english : (product.description ?? '')
}

/** A coleção's description in the site's language, by the same rule as a product's. */
export function collectionDescription(
  collection: { description?: string | null; description_en?: string | null },
  locale: Locale
): string {
  return productDescription(collection, locale)
}

/**
 * A product type's name in the site's language (the Loja's type filter):
 * the same rule as a product's, English when it has one.
 */
export function categoryName(category: { name: string; name_en?: string | null }, locale: Locale): string {
  return productName(category, locale)
}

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

/**
 * Options in a natural order: 1, 2 … 10 rather than 1, 10, 2, and names
 * alphabetically, ignoring case and accents. The database hands variants
 * back in no fixed order, so after an edit they came out shuffled. Ties
 * (two options with the same name) keep the order they came in.
 */
export function sortVariants<T extends { value: string }>(variants: readonly T[]): T[] {
  return [...variants].sort((a, b) =>
    a.value.trim().localeCompare(b.value.trim(), 'pt', { numeric: true, sensitivity: 'base' })
  )
}

/**
 * The product's general photographs: its own, less any picked for one of its
 * options. The same whichever option is chosen (a piece worn, the whole
 * range together).
 */
export function generalImages(product: Pick<Product, 'images' | 'variants'>): string[] {
  const used = new Set((product.variants ?? []).flatMap(variantImages))
  return product.images.filter((src) => !used.has(src))
}

/**
 * The gallery to show for a product: with an option that has photographs of
 * its own, the general ones first, then the option's (client, 9 Dec 2026:
 * the general photo disappeared once a colour had photos, as the option's
 * used to replace the product's). Options without photos of their own share
 * the product's, as before.
 *
 * With no option chosen yet, the general ones only: no colour's photographs
 * before the customer picks one (client, 13 Dec 2026: a colour nobody chose
 * confused people). All the product's when every one of them belongs to an
 * option, so the page is never blank.
 */
export function galleryFor(
  product: Product,
  variant: ProductVariant | null
): string[] {
  const general = generalImages(product)
  if (!variant) return general.length ? general : product.images
  const own = variantImages(variant)
  if (!own.length) return product.images
  return [...general, ...own.filter((src) => !general.includes(src))]
}

/** A product's first photograph: its own, or else its first option's, so a card is never blank while there is one. */
export function leadImage(product: Pick<Product, 'images' | 'variants'>): string | null {
  return product.images[0] ?? sortVariants(product.variants ?? []).map((v) => variantImages(v)[0]).find(Boolean) ?? null
}

/**
 * A variant can be bought: switched on, with a piece left. An order that
 * takes the last piece switches it off, so either alone means sold out.
 */
export function variantAvailable(v: Pick<ProductVariant, 'stock' | 'is_active'>): boolean {
  return v.is_active !== false && (v.stock ?? 0) > 0
}

/**
 * Nothing of this product is left to buy: every variant sold out, or, for
 * a product without variants, its own stock at 0. The shop shows it greyed
 * out with "Já fui!".
 *
 * A product without variants on a database that has no products.stock yet
 * stays for sale, as it always did.
 */
export function isSoldOut(product: Pick<Product, 'variants' | 'stock'>): boolean {
  const variants = product.variants ?? []
  if (variants.length) return !variants.some(variantAvailable)
  return typeof product.stock === 'number' && product.stock <= 0
}

/**
 * A product row as PostgREST returns it, variants embedded under the
 * table's name, turned into a Product. Without this a card sees no variants
 * and cannot tell that every one of them is sold.
 */
export function withVariants<T extends Product & { product_variants?: ProductVariant[] | null }>(
  row: T
): Product {
  return { ...row, variants: row.product_variants ?? row.variants ?? [] }
}
