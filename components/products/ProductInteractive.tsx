'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useCartStore } from '@/lib/stores/cart'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { useT } from '@/components/i18n/I18nProvider'
import { Heart, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { toast } from 'sonner'
import { galleryFor, variantImages as variantGallery } from '@/lib/products'
import type { Product, ProductVariant } from '@/types'

interface ProductInteractiveProps {
  product: Product
}

/**
 * The same split as the front page: photograph on one side, a narrow column
 * of type on the other, butted together with no container between them.
 *
 * Variants are set as plain type with a rule under the chosen one, the same
 * device the catalogue filters and the header use. The bordered buttons this
 * replaced were the heaviest objects in the column and competed with the one
 * control that matters here, which is the add to basket.
 */
export function ProductInteractive({ product }: ProductInteractiveProps) {
  const { t } = useT()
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
    <>
      <section className="grid grid-cols-1 lg:grid-cols-[1fr_420px] xl:grid-cols-[1fr_480px] lg:min-h-[100dvh]">

        {/* ── Photograph ── */}
        <div className="relative min-h-[58dvh] lg:min-h-0 bg-[#EFEFEF]">
          {activeImage ? (
            <Image
              src={activeImage}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 65vw"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-[12px] text-ink-faint">{t.product.noImage}</span>
            </div>
          )}


          {/* Variant gallery, over the photograph rather than beside it, so
              the type column stays a single uninterrupted reading order. */}
          {variantStrip.length > 1 && (
            <div className="absolute left-6 bottom-6 sm:left-8 sm:bottom-8 flex gap-2">
              {variantStrip.map((img, i) => (
                <button
                  key={img}
                  onClick={() => setActiveImage(img)}
                  aria-label={`${product.name} ${i + 1}`}
                  aria-pressed={activeImage === img}
                  className={`relative w-12 h-12 sm:w-14 sm:h-14 overflow-hidden bg-white/10 backdrop-blur-[2px] transition-[opacity,scale] duration-150 active:scale-[0.96] ${
                    activeImage === img ? 'opacity-100' : 'opacity-55 hover:opacity-90'
                  }`}
                >
                  <Image src={img} alt="" fill sizes="56px" className="object-cover" />
                  <span
                    aria-hidden
                    className={`absolute inset-0 outline -outline-offset-1 transition-[outline-color] duration-150 ${
                      activeImage === img ? 'outline-2 outline-white' : 'outline-1 outline-white/40'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Type column ── */}
        <div className="flex flex-col gap-10 px-6 sm:px-8 pt-10 pb-12 lg:pt-24">

          <Link
            href={product.collection ? `/collections/${product.collection.slug}` : '/products'}
            className="inline-flex items-center gap-1 self-start text-[12px] text-ink-muted hover:text-ink transition-colors duration-150"
          >
            <ChevronLeft size={14} strokeWidth={1.5} aria-hidden />
            {product.collection ? product.collection.name : t.product.backToShop}
          </Link>

          <div>
            <h1 className="text-[26px] sm:text-[32px] leading-[1.05] tracking-[-0.02em] text-ink text-balance">
              {product.name}
            </h1>
            <p className="mt-2.5 text-[15px] text-ink tabular-nums">€{finalPrice.toFixed(2)}</p>
          </div>

          {product.tags && product.tags.length > 0 && (
            <p className="text-[11px] text-ink-faint">
              {product.tags.map((tag) => tag.name).join(', ')}
            </p>
          )}

          {product.description && (
            <p className="text-[14px] text-ink-muted leading-[1.6] max-w-[44ch] whitespace-pre-line">
              {product.description}
            </p>
          )}

          {Object.keys(byType).length > 0 && (
            <div className="space-y-7">
              {Object.entries(byType).map(([type, items]) => {
                // A group renders as swatches only when its options actually
                // carry colours. A group of sizes has none, so it falls back
                // to names rather than painting a row of identical dots.
                const asSwatches = items.some((v) => v.color)
                const chosen = items.find((v) => v.id === selectedVariant?.id)

                return (
                  <div key={type}>
                    {/* The design names the chosen option here rather than the
                        group, so the swatches below need no caption. */}
                    <p className="text-[14px] text-ink mb-3">
                      {chosen?.value ?? items[0]?.label ?? type}
                    </p>

                    {asSwatches ? (
                      <div className="flex flex-wrap gap-2.5">
                        {items.map((v) => {
                          const isSelected = selectedVariant?.id === v.id
                          const outOfStock = v.stock === 0
                          return (
                            <button
                              key={v.id}
                              onClick={() => !outOfStock && handleVariantChange(v)}
                              disabled={outOfStock}
                              aria-pressed={isSelected}
                              // The name is the accessible label: a colour
                              // alone tells a screen reader nothing.
                              aria-label={outOfStock ? `${v.value} (esgotado)` : v.value}
                              title={v.value}
                              className={`relative w-[18px] h-[18px] rounded-full transition-[box-shadow,opacity,scale] duration-150 active:scale-[0.92] ${
                                outOfStock ? 'opacity-30 cursor-not-allowed' : 'hover:opacity-80'
                              } ${
                                isSelected
                                  ? 'ring-1 ring-ink ring-offset-2 ring-offset-paper'
                                  : 'ring-1 ring-[oklch(0_0_0/0.15)]'
                              }`}
                              style={{ backgroundColor: v.color ?? '#EFEFEF' }}
                            />
                          )
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-x-5 gap-y-2.5">
                        {items.map((v) => {
                          const isSelected = selectedVariant?.id === v.id
                          const outOfStock = v.stock === 0
                          return (
                            <button
                              key={v.id}
                              onClick={() => !outOfStock && handleVariantChange(v)}
                              disabled={outOfStock}
                              aria-pressed={isSelected}
                              className={`group relative text-[14px] leading-none pb-1 transition-[color,scale] duration-150 active:scale-[0.96] ${
                                outOfStock
                                  ? 'text-ink-faint line-through cursor-not-allowed'
                                  : isSelected
                                  ? 'text-ink'
                                  : 'text-ink-muted hover:text-ink'
                              }`}
                            >
                              {v.value}
                              {!outOfStock && (
                                <span
                                  aria-hidden
                                  className={`pointer-events-none absolute left-0 -bottom-px h-px w-full bg-current origin-left transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
                                    isSelected ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                                  }`}
                                />
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {/* Price difference moves off the swatch, which has no
                        room for it, onto its own line. */}
                    {chosen && chosen.price_modifier !== 0 && (
                      <p className="text-[12px] text-ink-muted mt-2.5 tabular-nums">
                        {chosen.price_modifier < 0 ? '-' : '+'}€
                        {Math.abs(chosen.price_modifier).toFixed(2)}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          <div className="flex items-stretch gap-3 pt-2">
            <button
              onClick={handleAddToCart}
              className="flex-1 bg-ink text-paper text-[13px] py-3.5 transition-[background-color,scale] duration-150 hover:bg-ink-muted active:scale-[0.96]"
            >
              {t.product.addToCart}
            </button>
            <button
              onClick={toggleWishlist}
              aria-label={wished ? t.product.removeFromWishlist : t.product.saveToWishlist}
              aria-pressed={wished}
              className="w-12 flex items-center justify-center border border-border hover:border-ink transition-[border-color,scale] duration-150 active:scale-[0.96]"
            >
              <Heart
                size={16}
                strokeWidth={1.5}
                className={wished ? 'fill-ink stroke-ink' : 'stroke-ink-muted'}
              />
            </button>
          </div>

          <p className="text-[11px] text-ink-faint leading-[1.6] whitespace-pre-line mt-auto">
            {t.product.craftNote}
          </p>
        </div>
      </section>

      {/* ── Further photographs ── */}
      {product.images.length > 1 && (
        <section className="max-w-[1400px] mx-auto px-6 sm:px-8 py-20 sm:py-24">
          <p className="text-[11px] text-ink-faint mb-5">{t.product.morePhotos}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-5">
            {product.images.map((img, i) => (
              <button
                key={img}
                onClick={() => setLightboxIndex(i)}
                className="group relative aspect-[4/5] overflow-hidden bg-[#EFEFEF] transition-[scale] duration-150 active:scale-[0.99]"
              >
                <Image
                  src={img}
                  alt={`${product.name} ${i + 1}`}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                />
                <span
                  aria-hidden
                  className="absolute inset-0 pointer-events-none outline outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]"
                />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ── Lightbox ── */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-paper flex items-center justify-center rise"
          onClick={() => setLightboxIndex(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            onClick={() => setLightboxIndex(null)}
            className="absolute top-6 right-6 text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
            aria-label="Fechar"
          >
            <X size={20} strokeWidth={1.5} />
          </button>

          <span className="absolute top-6 left-1/2 -translate-x-1/2 text-[11px] text-ink-faint tabular-nums">
            {String(lightboxIndex + 1).padStart(2, '0')} / {String(product.images.length).padStart(2, '0')}
          </span>

          <div
            className="relative w-full max-w-4xl h-[78vh] mx-6 sm:mx-20"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={product.images[lightboxIndex]}
              alt={`${product.name} ${lightboxIndex + 1}`}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>

          {product.images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setLightboxIndex((i) => (i === null ? 0 : (i - 1 + product.images.length) % product.images.length))
                }}
                className="absolute left-4 p-3 text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
                aria-label="Imagem anterior"
              >
                <ChevronLeft size={26} strokeWidth={1.5} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setLightboxIndex((i) => (i === null ? 0 : (i + 1) % product.images.length))
                }}
                className="absolute right-4 p-3 text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
                aria-label="Próxima imagem"
              >
                <ChevronRight size={26} strokeWidth={1.5} />
              </button>
            </>
          )}
        </div>
      )}
    </>
  )
}
