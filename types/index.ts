export interface Tag {
  id: string
  name: string
  slug: string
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
  created_at: string
  tags?: Tag[]
  variants?: ProductVariant[]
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

export type OrderStatus = 'pending_approval' | 'approved' | 'declined' | 'paid'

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
  stripe_multibanco_intent_id: string | null
  stripe_multibanco_entity: string | null
  stripe_multibanco_reference: string | null
  stripe_multibanco_expires_at: string | null
  stripe_card_session_id: string | null
  stripe_card_url: string | null
  created_at: string
  updated_at: string
  items?: OrderItem[]
}
