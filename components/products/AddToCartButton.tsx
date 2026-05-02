'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useCartStore } from '@/lib/stores/cart'
import { VariantSelector } from './VariantSelector'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { Heart, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import type { Product, ProductVariant } from '@/types'

interface AddToCartButtonProps {
  product: Product
}

export function AddToCartButton({ product }: AddToCartButtonProps) {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    product.variants?.[0] ?? null
  )
  const { addItem: addToCart } = useCartStore()
  const { addItem: addToWish, removeItem: removeWish, hasItem } = useWishlistStore()
  const wished = hasItem(product.id)

  function handleAddToCart() {
    const price = product.price + (selectedVariant?.price_modifier ?? 0)
    addToCart({
      product_id: product.id,
      name: product.name,
      price,
      image: product.images[0] ?? '',
      slug: product.slug,
      quantity: 1,
      variant: selectedVariant
        ? {
            id: selectedVariant.id,
            label: selectedVariant.label,
            value: selectedVariant.value,
            type: selectedVariant.type,
          }
        : undefined,
    })
    toast.success('Added to bag')
  }

  function toggleWishlist() {
    if (wished) {
      removeWish(product.id)
      toast('Removed from wishlist')
    } else {
      addToWish({
        product_id: product.id,
        name: product.name,
        price: product.price,
        image: product.images[0] ?? '',
        slug: product.slug,
      })
      toast.success('Saved to wishlist')
    }
  }

  return (
    <div className="space-y-5">
      {product.variants && product.variants.length > 0 && (
        <VariantSelector
          variants={product.variants}
          selected={selectedVariant}
          onChange={setSelectedVariant}
        />
      )}

      <div className="flex gap-3">
        <Button
          onClick={handleAddToCart}
          className="flex-1 bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-12"
        >
          <ShoppingBag size={14} className="mr-2" />
          Add to Bag
        </Button>
        <button
          onClick={toggleWishlist}
          aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
          className="w-12 h-12 flex items-center justify-center border border-[#A89880] hover:border-ink transition-colors"
        >
          <Heart size={16} className={wished ? 'fill-ink stroke-ink' : 'stroke-ink'} />
        </button>
      </div>
    </div>
  )
}
