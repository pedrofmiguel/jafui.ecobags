/**
 * Tags describe the object itself. Curated groupings are Coleções now — a
 * first-class table rather than a second meaning layered onto tags.
 */
export type TagType = 'product_type'

export interface Tag {
  id: string
  /** The Portuguese name. */
  name: string
  /** The English name; the Portuguese one shows while it is empty. Missing before the 2026-11-24 tag-english migration. */
  name_en?: string | null
  /** Set from the Portuguese name when the tag is made, and kept on renames: dev and prod match tags by it. */
  slug: string
  type: TagType
}

export interface ProductVariant {
  id: string
  product_id: string
  /**
   * The group this option belongs to: 'color' for most products, but a
   * product may instead group by 'size', 'material' or anything else she
   * names. Free text rather than a union, because the set is hers to extend
   * from the backoffice and a union here would silently exclude new groups.
   *
   * A product carries ONE group. Every bag is one of a kind, so a variant is
   * a physical piece, not a point in a size-by-colour matrix.
   */
  type: string
  /** The group's display name, e.g. "Cor". Repeated on each option in it. */
  label: string
  value: string
  /** Pieces left. One unless the atelier has more; an order takes one. */
  stock: number
  /**
   * False once sold out (an order took the last piece) or after a refused
   * order. Raising the stock in the backoffice switches it back on. Use
   * variantAvailable() rather than reading this alone.
   */
  is_active?: boolean
  price_modifier: number
  /** @deprecated Read-only fallback for rows written before galleries. Use images. */
  image?: string
  /** The variant gallery. Replaces the product gallery while selected. */
  images?: string[]
  /**
   * Hex swatch for this option, e.g. '#244B51'. Only meaningful for a colour
   * group; a size group leaves it null and the option renders as its name.
   */
  color?: string | null
  /**
   * The variant's own product type. Takes precedence over the product's for
   * shipping weight, so a collection can hold a porta-chaves and a mochila
   * and each is costed correctly.
   */
  category_id?: string | null
  category?: ProductCategory | null
}

export interface ProductCategory {
  id: string
  /** The Portuguese name. The Loja's ?tipo= links are made from it, in both languages. */
  name: string
  /** The English name; the Portuguese one shows while it is empty. Missing before the 2026-11-28 category-english migration. */
  name_en?: string | null
  weight_g: number
  sort_order: number
  created_at?: string
}

export interface ShippingRate {
  id: string
  /** lib/shipping-zones.ts. Absent before migrations/2026-11-21-shipping-zones.sql: mainland Portugal. */
  zone?: string
  max_weight_g: number
  price: number
  sort_order: number
}

export type DiscountType = 'percent' | 'fixed'

export interface Coupon {
  id: string
  code: string
  discount_type: DiscountType
  discount_value: number
  min_order_total: number
  max_uses: number | null
  used_count: number
  expires_at: string | null
  is_active: boolean
  created_at?: string
}

export interface Product {
  id: string
  /** The Portuguese name. Orders and emails keep it. */
  name: string
  /** The English name, or empty: the English site then shows `name` (productName()). */
  name_en?: string | null
  slug: string
  /** The Portuguese description. */
  description: string
  /** The English description, or empty: the English site then shows `description` (productDescription()). */
  description_en?: string | null
  price: number
  images: string[]
  is_active: boolean
  /**
   * Pieces left, for a product WITHOUT variants; one unless the atelier has
   * more. A product with variants ignores it. Missing on a database that
   * has not run migrations/2026-11-19-stock-sells-out.sql.
   */
  stock?: number
  is_surprise: boolean
  category_id?: string | null
  created_at: string
  /** Ticked to show on the front page. The full catalogue lives on /products. */
  is_featured?: boolean
  /** The coleção this product sits in, if any. */
  collection_id?: string | null
  tags?: Tag[]
  variants?: ProductVariant[]
  /** Shipping weight bracket. Nothing to do with the coleção. */
  category?: ProductCategory | null
  /** Populated on a product page, for the breadcrumb back to its coleção. */
  collection?: Collection | null
}

/**
 * A curated grouping of products — "Coleção Lava".
 *
 * Never sold, which is exactly why it is not a product: no price, no stock,
 * no weight, no variants. Keeping it out of the products table means no
 * query that means "things a customer can buy" has to remember to exclude it.
 */
export interface Collection {
  id: string
  name: string
  slug: string
  /** The Portuguese description. */
  description?: string | null
  /** The English description, or empty: the English site then shows `description` (collectionDescription()). */
  description_en?: string | null
  image?: string | null
  is_active: boolean
  is_featured: boolean
  sort_order: number
  created_at?: string
  /** Hex band behind this colecao in the front page hero, e.g. '#8A9A6B'. */
  accent_color?: string | null
  /** Populated on listing pages. */
  products?: Product[]
}

export interface StoreLocation {
  id: string
  name: string
  address: string
  /**
   * What to type into Google Maps to find this place, e.g.
   * "Mercado da Alegria, Porto". The site turns it into a search link.
   */
  maps_query?: string | null
  /** Optional since the move to maps_query; kept where a row still has them. */
  lat?: number | null
  lng?: number | null
  website?: string
  created_at: string
}

export interface CartItem {
  product_id: string
  name: string
  /** The English name when it was added, if it had one (productName()). */
  name_en?: string | null
  price: number
  image: string
  slug: string
  quantity: number
  /** Snapshot of the product category weight at add-to-cart time. */
  weight_g?: number
  variant?: {
    id: string
    label: string
    value: string
    type: string
  }
}

export interface WishlistItem {
  product_id: string
  name: string
  name_en?: string | null
  price: number
  image: string
  slug: string
}

/**
 * pending_approval → approved | declined; approved → paid (SumUp, or by
 * hand); paid → processing; processing → sent; sent → returned.
 */
export type OrderStatus =
  | 'pending_approval'
  | 'approved'
  | 'declined'
  | 'paid'
  | 'processing'
  | 'sent'
  | 'returned'

export type ShippingMethod = 'mail' | 'pickup'

export interface OrderItem {
  id: string
  order_id: string
  product_id: string | null
  variant_id: string | null
  product_name: string
  variant_label: string | null
  variant_value: string | null
  price: number
  quantity: number
  image: string | null
}

export interface Order {
  id: string
  status: OrderStatus
  customer_name: string
  customer_email: string
  customer_phone: string | null
  address: string
  city: string
  postal_code: string
  /** Asked at checkout for mail delivery; null on pickup and on older orders. */
  country?: string | null
  /** State, province, county...: asked where the country's addresses have one. */
  region?: string | null
  notes: string | null
  total: number
  shipping_method: ShippingMethod | null
  shipping_fee: number | null
  sent_at: string | null
  /** When each step happened. Missing before the 2026-11-19 order-statuses migration. */
  paid_at?: string | null
  /** Marked paid by hand (MB Way, cash...) rather than by SumUp. */
  paid_manually?: boolean
  processing_at?: string | null
  returned_at?: string | null
  /** Posted orders: typed when marked as sent. Missing before the 2026-11-24 order-tracking migration. */
  tracking_number?: string | null
  /** The language the customer shopped in; the order's emails go out in it. Absent before migrations/2026-11-29-order-locale.sql. */
  locale?: 'pt' | 'en' | null
  /** Hand delivery: the market chosen in the checkout, as it was then (read with pickupChoiceFrom). Absent before migrations/2026-12-09-order-pickup-market.sql. */
  pickup_market?: unknown
  /** Pieces she took off or swapped before approving (read with itemChangesFrom). Absent before migrations/2026-12-09-order-item-changes.sql. */
  item_changes?: unknown
  sumup_checkout_id: string | null
  sumup_checkout_url: string | null
  sumup_transaction_id: string | null
  created_at: string
  updated_at: string
  items?: OrderItem[]
}
