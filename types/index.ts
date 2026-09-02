/** Collections are curated groupings; product types describe the object. */
export type TagType = 'collection' | 'product_type'

export interface Tag {
  id: string
  name: string
  slug: string
  type: TagType
}

export interface ProductVariant {
  id: string
  product_id: string
  type: 'color' | 'surprise'
  label: string
  value: string
  stock: number
  price_modifier: number
  image?: string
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
  name: string
  weight_g: number
  sort_order: number
  created_at?: string
}

export interface ShippingRate {
  id: string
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
  name: string
  slug: string
  description: string
  price: number
  images: string[]
  is_active: boolean
  is_surprise: boolean
  category_id?: string | null
  created_at: string
  tags?: Tag[]
  variants?: ProductVariant[]
  category?: ProductCategory | null
}

export interface StoreLocation {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  website?: string
  created_at: string
}

export interface CartItem {
  product_id: string
  name: string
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
  price: number
  image: string
  slug: string
}

export type OrderStatus = 'pending_approval' | 'approved' | 'declined' | 'paid' | 'sent'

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
  notes: string | null
  total: number
  shipping_method: ShippingMethod | null
  shipping_fee: number | null
  sent_at: string | null
  sumup_checkout_id: string | null
  sumup_checkout_url: string | null
  sumup_transaction_id: string | null
  created_at: string
  updated_at: string
  items?: OrderItem[]
}
