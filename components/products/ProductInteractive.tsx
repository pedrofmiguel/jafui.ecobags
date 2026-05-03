'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useCartStore } from '@/lib/stores/cart'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { Heart, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import type { Product, ProductVariant } from '@/types'

interface ProductInteractiveProps {
  product: Product
}

export function ProductInteractive({ product }: ProductInteractiveProps) {
  const firstImage = product.images[0] ?? null
  const [activeImage, setActiveImage] = useState<string | null>(firstImage)
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    product.variants?.[0] ?? null
  )

  const { addItem: addToCart } = useCartStore()
  const { addItem: addToWish, removeItem: removeWish, hasItem } = useWishlistStore()
  const wished = hasItem(product.id)

  function handleVariantChange(v: ProductVariant) {
    setSelectedVariant(v)
    if (v.image) setActiveImage(v.image)
  }

  function handleAddToCart() {
    const price = product.price + (selectedVariant?.price_modifier ?? 0)
    addToCart({
      product_id: product.id,
      name: product.name,
      price,
      image: activeImage ?? '',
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
        image: firstImage ?? '',
        slug: product.slug,
      })
      toast.success('Saved to wishlist')
    }
  }

  // All images: product images + any variant images not already in the list
  const variantImages = (product.variants ?? [])
    .map((v) => v.image)
    .filter((img): img is string => !!img && !product.images.includes(img))
  const allThumbnails = [...product.images, ...variantImages]

  // Group variants by type
  const byType = (product.variants ?? []).reduce<Record<string, ProductVariant[]>>(
    (acc, v) => {
      acc[v.type] = [...(acc[v.type] ?? []), v]
      return acc
    },
    {}
  )

  const finalPrice = product.price + (selectedVariant?.price_modifier ?? 0)

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
      {/* Gallery */}
      <div className="space-y-3">
        <div className="relative aspect-[4/5] bg-[#D5C5B0] overflow-hidden">
          {activeImage ? (
            <Image
              src={activeImage}
              alt={product.name}
              fill
              className="object-cover transition-opacity duration-300"
              priority
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-[#A89880] text-xs tracking-widest uppercase">No image</span>
            </div>
          )}
        </div>

        {allThumbnails.length > 1 && (
          <div className="grid grid-cols-5 gap-2">
            {allThumbnails.map((img, i) => (
              <button
                key={img}
                onClick={() => setActiveImage(img)}
                className={`relative aspect-square bg-[#D5C5B0] overflow-hidden transition-all ${
                  activeImage === img
                    ? 'ring-2 ring-ink ring-offset-1 ring-offset-[#C4B49C]'
                    : 'opacity-60 hover:opacity-100'
                }`}
              >
                <Image
                  src={img}
                  alt={`${product.name} ${i + 1}`}
                  fill
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="space-y-6">
        {product.is_surprise && (
          <span className="inline-block bg-ink text-[#F7F3EE] text-[9px] tracking-widest uppercase px-2 py-0.5">
            Surprise Item
          </span>
        )}

        <div>
          <h1 className="text-2xl md:text-3xl font-light tracking-[0.1em] uppercase text-ink">
            {product.name}
          </h1>
          <p className="text-xl text-ink mt-2">€{finalPrice.toFixed(2)}</p>
        </div>

        {product.tags && product.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {product.tags.map((tag) => (
              <Badge
                key={tag.id}
                variant="outline"
                className="text-[9px] tracking-widest uppercase border-[#A89880] text-[#8C7D67] rounded-none"
              >
                {tag.name}
              </Badge>
            ))}
          </div>
        )}

        {product.description && (
          <p className="text-sm text-[#8C7D67] leading-relaxed">{product.description}</p>
        )}

        {/* Variant selectors */}
        {Object.keys(byType).length > 0 && (
          <div className="space-y-4">
            {Object.entries(byType).map(([type, items]) => (
              <div key={type}>
                <p className="text-[10px] tracking-widest uppercase text-[#8C7D67] mb-2 capitalize">
                  {type}
                </p>
                <div className="flex flex-wrap gap-2">
                  {items.map((v) => {
                    const isSelected = selectedVariant?.id === v.id
                    const outOfStock = v.stock === 0
                    return (
                      <button
                        key={v.id}
                        onClick={() => !outOfStock && handleVariantChange(v)}
                        disabled={outOfStock}
                        className={`relative px-3 py-1.5 text-xs border transition-colors ${
                          isSelected
                            ? 'bg-ink text-[#F7F3EE] border-ink'
                            : outOfStock
                            ? 'opacity-30 cursor-not-allowed border-[#A89880] text-ink'
                            : 'border-[#A89880] text-ink hover:border-ink'
                        }`}
                      >
                        {/* Variant thumbnail preview if it has an image */}
                        {v.image && (
                          <span className="inline-block w-4 h-4 mr-1.5 align-middle rounded-sm overflow-hidden relative -top-px">
                            <Image src={v.image} alt={v.value} width={16} height={16} className="object-cover w-full h-full" />
                          </span>
                        )}
                        {v.label !== v.value ? `${v.value}` : v.value}
                        {v.price_modifier > 0 && (
                          <span className="ml-1 text-[#8C7D67]">
                            +€{v.price_modifier.toFixed(2)}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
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

        <p className="text-[10px] text-[#A89880] tracking-wide leading-relaxed">
          Each piece is unique — made from upcycled fabrics. Minor variations in colour and texture
          are part of the charm.
        </p>
      </div>
    </div>
  )
}
