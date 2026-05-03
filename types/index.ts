export interface Tag {
  id: string
  name: string
  slug: string
}

export interface ProductVariant {
  id: string
  product_id: string
  type: 'color' | 'size' | 'surprise'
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
