'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useCartStore } from '@/lib/stores/cart'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { useT } from '@/components/i18n/I18nProvider'
import { Heart, ShoppingBag, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { toast } from 'sonner'
import { galleryFor, isBuyable, variantImages as variantGallery } from '@/lib/products'
import { ProductCard } from './ProductCard'
import type { Product, ProductVariant } from '@/types'

interface ProductInteractiveProps {
  product: Product
}

export function ProductInteractive({ product }: ProductInteractiveProps) {
  const { t } = useT()
  // A categoria that does not sell directly is a container: it keeps its
  // gallery and description but drops price, variants and add-to-cart.
  const buyable = isBuyable(product)
  const children = product.children ?? []

  const firstVariant = product.variants?.[0] ?? null
  const fallback = product.images[0] ?? null

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(firstVariant)
  const [activeImage, setActiveImage] = useState<string | null>(
    galleryFor(product, firstVariant)[0] ?? fallback
  )

  // The strip under the main image is the selected variant's own gallery.
  // When a variant has no photos the product gallery further down covers it,
  // so the strip stays hidden rather than repeating those thumbnails.
  const variantStrip = selectedVariant ? variantGallery(selectedVariant) : []
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const { addItem: addToCart } = useCartStore()
  const { addItem: addToWish, removeItem: removeWish, hasItem } = useWishlistStore()
  const wished = hasItem(product.id)

  // Keyboard navigation + scroll lock for lightbox
  useEffect(() => {
    if (lightboxIndex === null) return
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setLightboxIndex(null)
      if (e.key === 'ArrowLeft')
        setLightboxIndex((i) => (i === null ? 0 : (i - 1 + product.images.length) % product.images.length))
      if (e.key === 'ArrowRight')
        setLightboxIndex((i) => (i === null ? 0 : (i + 1) % product.images.length))
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [lightboxIndex, product.images.length])

  function handleVariantChange(v: ProductVariant) {
    setSelectedVariant(v)
    setActiveImage(galleryFor(product, v)[0] ?? fallback)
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
      // Variant type wins: a collection can hold a 20g porta-chaves and a
      // 400g mochila, and each must be costed on its own weight.
      weight_g: selectedVariant?.category?.weight_g ?? product.category?.weight_g,
      variant: selectedVariant
        ? {
            id: selectedVariant.id,
            label: selectedVariant.label,
            value: selectedVariant.value,
            type: selectedVariant.type,
          }
        : undefined,
    })
    toast.success(t.product.addedToCart)
  }

  function toggleWishlist() {
    if (wished) {
      removeWish(product.id)
      toast(t.product.removedFromWishlist)
    } else {
      addToWish({
        product_id: product.id,
        name: product.name,
        price: product.price,
        image: fallback ?? '',
        slug: product.slug,
      })
      toast.success(t.product.savedToWishlist)
    }
  }

  const byType = (product.variants ?? []).reduce<Record<string, ProductVariant[]>>(
    (acc, v) => {
      acc[v.type] = [...(acc[v.type] ?? []), v]
      return acc
    },
    {}
  )

  const finalPrice = product.price + (selectedVariant?.price_modifier ?? 0)

  return (
    <div className="space-y-16">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">

        {/* ── Left: main image + variation thumbnails ── */}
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
                <span className="text-[#A89880] text-xs tracking-widest uppercase">{t.product.noImage}</span>
              </div>
            )}
          </div>

          {/* Variation image thumbnails */}
          {variantStrip.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {variantStrip.map((img, i) => (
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

        {/* ── Right: product info ── */}
        <div className="space-y-6">
          {/* FEATURE ON HOLD: surpresa badge
          {product.is_surprise && (
            <span className="inline-block bg-ink text-[#F7F3EE] text-[9px] tracking-widest uppercase px-2 py-0.5">
              Surpresa
            </span>
          )}
          */}

          <div>
            <h1 className="text-2xl md:text-3xl font-light tracking-[0.1em] uppercase text-ink">
              {product.name}
            </h1>
            {buyable && <p className="text-xl text-ink mt-2">€{finalPrice.toFixed(2)}</p>}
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
          {buyable && Object.keys(byType).length > 0 && (
            <div className="space-y-4">
              {Object.entries(byType).map(([type, items]) => (
                <div key={type}>
                  <p className="text-[11px] font-semibold tracking-widest uppercase text-[#5C4030] mb-2">
                    {items[0]?.label || ''}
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
                          aria-pressed={isSelected}
                          // border-2 on every state so selecting one does not
                          // shift the row by a pixel.
                          className={`relative px-4 py-2.5 text-sm font-medium border-2 transition-colors ${
                            isSelected
                              ? 'bg-ink text-[#F7F3EE] border-ink'
                              : outOfStock
                              ? 'cursor-not-allowed border-[#C4B49C] text-[#8C7D67] line-through'
                              : 'border-[#8C7D67] text-ink hover:border-ink hover:bg-[#E4D8C4]'
                          }`}
                        >
                          {v.value}
                          {v.price_modifier !== 0 && (
                            // Flips with selection. A single fixed colour was
                            // unreadable on one state or the other.
                            <span
                              className={`ml-1.5 ${
                                isSelected ? 'text-[#D4C4A8]' : 'text-[#5C4030]'
                              }`}
                            >
                              {v.price_modifier < 0 ? '-' : ''}€{Math.abs(v.price_modifier).toFixed(2)}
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
          {buyable && (
          <div className="flex gap-3">
            <Button
              onClick={handleAddToCart}
              className="flex-1 bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-12"
            >
              <ShoppingBag size={14} className="mr-2" />
              {t.product.addToCart}
            </Button>
            <button
              onClick={toggleWishlist}
              aria-label={wished ? t.product.removeFromWishlist : t.product.saveToWishlist}
              className="w-12 h-12 flex items-center justify-center border border-[#A89880] hover:border-ink transition-colors"
            >
              <Heart size={16} className={wished ? 'fill-ink stroke-ink' : 'stroke-ink'} />
            </button>
          </div>
          )}

          <p className="text-[10px] text-[#A89880] tracking-wide leading-relaxed whitespace-pre-line">
            {t.product.craftNote}
          </p>
        </div>
      </div>

      {/* ── Products inside this categoria ── */}
      {children.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold tracking-widest uppercase text-[#5C4030] mb-4">
            {t.product.chooseModel}
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
            {children.map((c) => (
              <ProductCard key={c.id} product={c} />
            ))}
          </div>
        </div>
      )}

      {/* ── More product images ── */}
      {product.images.length > 0 && (
        <div>
          <p className="text-[10px] tracking-widest uppercase text-[#8C7D67] mb-4">
            {t.product.morePhotos}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {product.images.map((img, i) => (
              <button
                key={img}
                onClick={() => setLightboxIndex(i)}
                className="relative aspect-[4/5] bg-[#D5C5B0] overflow-hidden group"
              >
                <Image
                  src={img}
                  alt={`${product.name} photo ${i + 1}`}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-ink/0 group-hover:bg-ink/10 transition-colors duration-300" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Lightbox ── */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-ink/95 flex items-center justify-center"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Close */}
          <button
            onClick={() => setLightboxIndex(null)}
            className="absolute top-5 right-5 text-[#F7F3EE]/60 hover:text-[#F7F3EE] transition-colors"
            aria-label="Fechar"
          >
            <X size={22} />
          </button>

          {/* Counter */}
          <span className="absolute top-5 left-1/2 -translate-x-1/2 text-[#F7F3EE]/40 text-[10px] tracking-widest uppercase">
            {lightboxIndex + 1} / {product.images.length}
          </span>

          {/* Image */}
          <div
            className="relative w-full max-w-3xl h-[80vh] mx-4 sm:mx-20"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={product.images[lightboxIndex]}
              alt={`${product.name} ${lightboxIndex + 1}`}
              fill
              className="object-contain"
            />
          </div>

          {/* Prev */}
          {product.images.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                setLightboxIndex((i) => (i === null ? 0 : (i - 1 + product.images.length) % product.images.length))
              }}
              className="absolute left-4 text-[#F7F3EE]/60 hover:text-[#F7F3EE] transition-colors p-3"
              aria-label="Imagem anterior"
            >
              <ChevronLeft size={32} />
            </button>
          )}

          {/* Next */}
          {product.images.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                setLightboxIndex((i) => (i === null ? 0 : (i + 1) % product.images.length))
              }}
              className="absolute right-4 text-[#F7F3EE]/60 hover:text-[#F7F3EE] transition-colors p-3"
              aria-label="Próxima imagem"
            >
              <ChevronRight size={32} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
