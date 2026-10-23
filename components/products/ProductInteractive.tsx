'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useCartStore } from '@/lib/stores/cart'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { useT } from '@/components/i18n/I18nProvider'
import { Heart, ArrowLeft, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { toast } from 'sonner'
import { galleryFor } from '@/lib/products'
import type { Product, ProductVariant } from '@/types'

interface ProductInteractiveProps {
  product: Product
}

/**
 * Built to the 20260613 frame.
 *
 * Two details carry the composition. The type column hangs from the bottom
 * rather than starting at the top: in the frame the button's baseline and the
 * thumbnail strip's baseline are the same line, which is what stops the two
 * columns reading as separate things that happen to sit side by side.
 *
 * And the photograph sits on white with no well, contained rather than
 * cropped. The frame uses cut-out studio shots; a photograph with its own
 * background letterboxes instead of being cut into, which is the kinder
 * failure of the two.
 */
export function ProductInteractive({ product }: ProductInteractiveProps) {
  const { t } = useT()
  const firstVariant = product.variants?.[0] ?? null
  const fallback = product.images[0] ?? null

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(firstVariant)
  const [activeImage, setActiveImage] = useState<string | null>(
    galleryFor(product, firstVariant)[0] ?? fallback
  )
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const { addItem: addToCart } = useCartStore()
  const { addItem: addToWish, removeItem: removeWish, hasItem } = useWishlistStore()
  const wished = hasItem(product.id)

  // The strip is whatever gallery is in play: the chosen variant's own
  // photographs when it has them, the product's otherwise.
  const gallery = galleryFor(product, selectedVariant)
  const activeIndex = Math.max(0, gallery.indexOf(activeImage ?? ''))

  // Keyboard navigation and scroll lock for the lightbox.
  useEffect(() => {
    if (!lightboxOpen) return
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setLightboxOpen(false)
      if (e.key === 'ArrowLeft') setActiveImage(gallery[(activeIndex - 1 + gallery.length) % gallery.length])
      if (e.key === 'ArrowRight') setActiveImage(gallery[(activeIndex + 1) % gallery.length])
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [lightboxOpen, gallery, activeIndex])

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
  const backHref = product.collection ? `/collections/${product.collection.slug}` : '/products'
  const backLabel = product.collection ? product.collection.name : t.product.backToShop

  return (
    <>
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-24 sm:pt-28">

        {/* Set large, and at the page's own margin rather than on the content
            grid, exactly as the frame places it. */}
        <Link
          href={backHref}
          className="group inline-flex items-center gap-3 text-[18px] sm:text-[21px] tracking-[-0.01em] text-ink hover:text-ink-muted transition-colors duration-150"
        >
          <ArrowLeft
            size={22}
            strokeWidth={1.5}
            aria-hidden
            className="transition-transform duration-200 ease-out group-hover:-translate-x-1 motion-reduce:transition-none"
          />
          {backLabel}
        </Link>

        <div className="mt-10 sm:mt-14 grid grid-cols-12 gap-x-6 lg:gap-x-10 gap-y-12">

          {/* ── Photographs ── */}
          <div className="col-span-12 lg:col-span-5 lg:col-start-2">
            <button
              type="button"
              onClick={() => activeImage && setLightboxOpen(true)}
              aria-label={t.product.morePhotos}
              className="relative block w-full aspect-square overflow-hidden transition-[scale] duration-150 active:scale-[0.995]"
            >
              {activeImage ? (
                <Image
                  src={activeImage}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-contain"
                />
              ) : (
                <span className="absolute inset-0 bg-[#D9D9D9]" />
              )}
            </button>

            {gallery.length > 1 && (
              <>
                {/* Rules off the image column only, as in the frame. */}
                <div className="border-t border-ink mt-4" />
                <div className="mt-5 grid grid-cols-5 gap-5">
                  {gallery.map((img, i) => (
                    <button
                      key={img}
                      onClick={() => setActiveImage(img)}
                      aria-label={`${product.name} ${i + 1}`}
                      aria-pressed={activeImage === img}
                      className={`relative aspect-square overflow-hidden bg-[#D9D9D9] transition-[opacity,scale] duration-150 active:scale-[0.96] ${
                        activeImage === img ? 'opacity-100' : 'opacity-55 hover:opacity-85'
                      }`}
                    >
                      <Image src={img} alt="" fill sizes="110px" className="object-cover" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* ── Type ──
              justify-end is the composition: the button's baseline lands on
              the thumbnail strip's, rather than the column starting level
              with the top of the photograph. */}
          <div className="col-span-12 lg:col-span-4 lg:col-start-8 flex flex-col justify-end">
            <h1 className="text-[20px] sm:text-[22px] tracking-[0.01em] uppercase text-ink">
              {product.name}
            </h1>
            <p className="mt-1.5 text-[18px] text-ink tabular-nums">€{finalPrice.toFixed(2)}</p>

            {product.tags && product.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center h-[22px] px-3 rounded-full border border-ink text-[10px] tracking-[0.12em] uppercase text-ink"
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            )}

            {Object.keys(byType).length > 0 && (
              <div className="mt-7 space-y-6">
                {Object.entries(byType).map(([type, items]) => {
                  // Swatches only where the options actually carry colours; a
                  // group of sizes would otherwise be a row of identical dots.
                  const asSwatches = items.some((v) => v.color)
                  const chosen = items.find((v) => v.id === selectedVariant?.id)

                  return (
                    <div key={type}>
                      <p className="text-[15px] text-ink mb-3">
                        {chosen?.value ?? items[0]?.label ?? type}
                      </p>

                      <div className={asSwatches ? 'flex flex-wrap gap-2.5' : 'flex flex-wrap gap-x-5 gap-y-2.5'}>
                        {items.map((v) => {
                          const isSelected = selectedVariant?.id === v.id
                          const outOfStock = v.stock === 0

                          if (asSwatches) {
                            return (
                              <button
                                key={v.id}
                                onClick={() => !outOfStock && handleVariantChange(v)}
                                disabled={outOfStock}
                                aria-pressed={isSelected}
                                // A colour alone tells a screen reader nothing.
                                aria-label={outOfStock ? `${v.value} (esgotado)` : v.value}
                                title={v.value}
                                className={`w-[21px] h-[21px] rounded-full transition-[box-shadow,opacity,scale] duration-150 active:scale-[0.92] ${
                                  outOfStock ? 'opacity-30 cursor-not-allowed' : 'hover:opacity-80'
                                } ${
                                  isSelected
                                    ? 'ring-1 ring-ink ring-offset-2 ring-offset-paper'
                                    : 'ring-1 ring-[oklch(0_0_0/0.15)]'
                                }`}
                                style={{ backgroundColor: v.color ?? '#D9D9D9' }}
                              />
                            )
                          }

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

            {product.description && (
              <p className="mt-7 text-[16px] text-ink leading-[1.35] whitespace-pre-line">
                {product.description}
              </p>
            )}

            {/* The frame prints an English paragraph in grey beneath the
                Portuguese one. Not built: products carry a single
                `description`, so showing a second would need a column on
                products and a second field for her to fill in a language she
                may not write. Worth deciding rather than assuming. */}

            <div className="mt-9 flex items-stretch gap-3">
              <button
                onClick={handleAddToCart}
                className="flex-1 h-[47px] border border-ink text-ink text-[13px] tracking-[0.08em] uppercase transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.98]"
              >
                {t.product.addToCart}
              </button>

              {/* Kept, though the frame has no heart here. Without it the one
                  piece someone is actually looking at is the only piece on the
                  site they cannot save. */}
              <button
                onClick={toggleWishlist}
                aria-label={wished ? t.product.removeFromWishlist : t.product.saveToWishlist}
                aria-pressed={wished}
                className="w-[47px] flex items-center justify-center border border-ink transition-[background-color,scale] duration-150 hover:bg-ink/5 active:scale-[0.96]"
              >
                <Heart
                  size={16}
                  strokeWidth={1.5}
                  className={wished ? 'fill-ink stroke-ink' : 'stroke-ink'}
                />
              </button>
            </div>

            {/* In the ink, and justified so it runs edge to edge under the
                buttons rather than stopping short of the heart. */}
            <p className="mt-5 text-[12px] text-ink leading-[1.6] text-justify whitespace-pre-line">
              {t.product.craftNote}
            </p>
          </div>
        </div>
      </div>

      {/* ── Lightbox ── */}
      {lightboxOpen && activeImage && (
        <div
          className="fixed inset-0 z-50 bg-paper flex items-center justify-center rise"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-6 right-6 text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
            aria-label={t.product.close}
          >
            <X size={20} strokeWidth={1.5} />
          </button>

          {gallery.length > 1 && (
            <span className="absolute top-6 left-1/2 -translate-x-1/2 text-[11px] text-ink-faint tabular-nums">
              {String(activeIndex + 1).padStart(2, '0')} / {String(gallery.length).padStart(2, '0')}
            </span>
          )}

          <div
            className="relative w-full max-w-4xl h-[78vh] mx-6 sm:mx-20"
            onClick={(e) => e.stopPropagation()}
          >
            <Image src={activeImage} alt={product.name} fill sizes="100vw" className="object-contain" />
          </div>

          {gallery.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setActiveImage(gallery[(activeIndex - 1 + gallery.length) % gallery.length])
                }}
                className="absolute left-4 p-3 text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
                aria-label={t.product.prevImage}
              >
                <ChevronLeft size={26} strokeWidth={1.5} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setActiveImage(gallery[(activeIndex + 1) % gallery.length])
                }}
                className="absolute right-4 p-3 text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
                aria-label={t.product.nextImage}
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
