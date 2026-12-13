'use client'

import { useRef, useState } from 'react'
import { useCartStore, pieceKey } from '@/lib/stores/cart'
import { useCartDrawer } from '@/lib/stores/ui'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { useIsMounted } from '@/lib/hooks/useIsMounted'
import { useT } from '@/components/i18n/I18nProvider'
import { interpolate } from '@/lib/i18n/dictionaries'
import { Heart, Check } from 'lucide-react'
import { BackLink } from '@/components/ui/BackLink'
import { Lightbox } from '@/components/ui/Lightbox'
import { ProductGallery } from '@/components/products/ProductGallery'
import { toast } from 'sonner'
import { galleryFor, isSoldOut, leadImage, productDescription, productName, sortVariants, variantAvailable, variantImages } from '@/lib/products'
import type { Product, ProductVariant } from '@/types'
import { formatPrice } from '@/lib/format'
import { tagName } from '@/lib/tags'

/**
 * The most options a phone shows before "Ver todas as cores (20)": two rows
 * of seven, what fits across a phone at 44px each. More than that and the
 * colours pushed the photograph off the screen before the name of the one
 * chosen. With a mouse, beside the photograph, every option shows.
 */
const PHONE_MAX_OPTIONS = 14

interface ProductInteractiveProps {
  product: Product
  /** A variant id to open on (a colour dot on a product card), if it can still be bought. */
  openOn?: string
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
export function ProductInteractive({ product, openOn }: ProductInteractiveProps) {
  const { t, locale } = useT()
  const name = productName(product, locale)
  const description = productDescription(product, locale)
  // In a natural order (1, 2 … 10), whatever order the database returned.
  const variants = sortVariants(product.variants ?? [])
  // No option is chosen for the customer: the page opens on the general
  // photographs, and a colour's own show once she picks it (client, 13 Dec
  // 2026: a colour nobody had chosen, its photos already in the gallery,
  // confused people). It used to open on the first that could be bought.
  // Arriving from a colour's dot on a card is a choice made, if it can still
  // be bought.
  const firstVariant = variants.find((v) => v.id === openOn && variantAvailable(v)) ?? null
  const fallback = leadImage(product)
  const soldOut = isSoldOut(product)

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(firstVariant)
  // The general photograph, first in the gallery; a colour arrived at from
  // its dot, on its own.
  const [activeImage, setActiveImage] = useState<string | null>(
    (firstVariant ? variantImages(firstVariant)[0] : undefined) ??
      galleryFor(product, firstVariant)[0] ??
      fallback
  )
  // "Adicionar ao cesto" pressed before any option was chosen: "Escolhe uma
  // cor" turns red until one is.
  const [mustChoose, setMustChoose] = useState(false)
  const optionsRef = useRef<HTMLDivElement>(null)
  // Which photograph is open large, or null when none is.
  const [viewing, setViewing] = useState<number | null>(null)
  // Option groups opened past PHONE_MAX_OPTIONS on a phone, by type.
  const [allShown, setAllShown] = useState<Record<string, boolean>>({})

  const { addItem: addToCart } = useCartStore()
  const openCart = useCartDrawer((s) => s.setOpen)
  const { addItem: addToWish, removeItem: removeWish, hasItem } = useWishlistStore()
  const wished = hasItem(product.id)

  // The piece on screen is the chosen variant, or the product when it has
  // none. Read only after hydration: the cart lives in localStorage, which
  // the server cannot see.
  const mounted = useIsMounted()
  const piece = pieceKey({ product_id: product.id, variant: selectedVariant ?? undefined })
  const inCartStored = useCartStore((s) => s.items.some((i) => pieceKey(i) === piece))
  const inCart = mounted && inCartStored

  // The strip is whatever gallery is in play: the general photographs, and
  // the chosen variant's own once there is one (galleryFor).
  const gallery = galleryFor(product, selectedVariant)
  // What the page and the large view page through: the gallery, or the one
  // photograph on show when the gallery is empty.
  const viewable = gallery.length ? gallery : activeImage ? [activeImage] : []
  const activeIndex = Math.max(0, viewable.indexOf(activeImage ?? ''))

  // Opening a photograph large also makes it the one on the page, so closing
  // the large view leaves the last photograph looked at in place.
  function view(i: number) {
    setViewing(i)
    if (viewable[i]) setActiveImage(viewable[i])
  }

  function handleVariantChange(v: ProductVariant, end: 'first' | 'last' = 'first') {
    setSelectedVariant(v)
    setMustChoose(false)
    // An option with photos of its own shows its first (its last when
    // stepped back into), past the general ones at the head of the gallery,
    // so choosing a colour shows that colour. Options that share the
    // product's photographs (one photograph of all the pieces, numbered)
    // keep the one on screen.
    const own = variantImages(v)
    if (own.length) {
      setActiveImage(end === 'last' ? own[own.length - 1] : own[0])
      return
    }
    const next = galleryFor(product, v)
    if (activeImage && next.includes(activeImage)) return
    setActiveImage((end === 'last' ? next[next.length - 1] : next[0]) ?? fallback)
  }

  // The gallery's arrows, once past this option's photographs, step to the
  // option before or after it in the order the dots show, wrapping round
  // and skipping any that cannot be bought (client, 29 Nov 2026).
  const buyable = variants.filter(variantAvailable)
  const at = selectedVariant ? buyable.findIndex((v) => v.id === selectedVariant.id) : -1
  const others = buyable.length - (at >= 0 ? 1 : 0)
  const optionBefore = others > 0 ? buyable[at >= 0 ? (at - 1 + buyable.length) % buyable.length : buyable.length - 1] : null
  const optionAfter = others > 0 ? buyable[(at + 1) % buyable.length] : null
  const stepTo = (v: ProductVariant | null, end: 'first' | 'last', word: string) =>
    v ? { label: interpolate(word, { name: v.value }), go: () => handleVariantChange(v, end) } : null

  // Adding opens the cart drawer, so the piece is seen going in and the way
  // to checkout is right there; a corner notice vanished in seconds and
  // covered the drawer's own button. A piece already in the cart is one of a
  // kind and cannot go in twice, so the same button just opens the cart.
  function handleAddToCart() {
    if (inCart) {
      openCart(true)
      return
    }
    if (soldOut || (selectedVariant && !variantAvailable(selectedVariant))) return
    // Nothing is chosen for her (see firstVariant): she picks the piece first.
    // The first option she can pick takes the focus, which brings the
    // options back into view on a phone, where they sit above the button.
    if (variants.length > 0 && !selectedVariant) {
      setMustChoose(true)
      const options = optionsRef.current?.querySelectorAll<HTMLButtonElement>('button[aria-pressed]:not([disabled])')
      Array.from(options ?? []).find((b) => b.offsetParent !== null)?.focus()
      return
    }
    const price = product.price + (selectedVariant?.price_modifier ?? 0)
    addToCart({
      product_id: product.id,
      name: product.name,
      name_en: product.name_en,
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
    openCart(true)
  }

  function toggleWishlist() {
    if (wished) {
      removeWish(product.id)
      toast(t.product.removedFromWishlist)
    } else {
      addToWish({
        product_id: product.id,
        name: product.name,
        name_en: product.name_en,
        price: product.price,
        image: fallback ?? '',
        slug: product.slug,
      })
      toast.success(t.product.savedToWishlist)
    }
  }

  const byType = variants.reduce<Record<string, ProductVariant[]>>(
    (acc, v) => {
      acc[v.type] = [...(acc[v.type] ?? []), v]
      return acc
    },
    {}
  )

  const finalPrice = product.price + (selectedVariant?.price_modifier ?? 0)
  return (
    <>
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-24 sm:pt-28">

        {/* Always the Loja, a piece in a coleção included: she wants people
            back among all the pieces, not only the coleção's (client, 30 Nov
            2026). */}
        <BackLink href="/products">{t.product.backToShop}</BackLink>

        {/* Closer on a phone, so the photograph and the colours under it
            share the screen. */}
        <div className="mt-6 sm:mt-14 grid grid-cols-12 gap-x-6 lg:gap-x-10 gap-y-8 lg:gap-y-12">

          {/* ── Photographs ── */}
          <div className="col-span-12 lg:col-span-5 lg:col-start-2">
            <ProductGallery
              images={viewable}
              active={activeIndex}
              onActive={(i) => viewable[i] && setActiveImage(viewable[i])}
              onOpen={view}
              name={name}
              soldOut={soldOut}
              prevOption={stepTo(optionBefore, 'last', t.product.prevOption)}
              nextOption={stepTo(optionAfter, 'first', t.product.nextOption)}
              optionsShareImages={!!selectedVariant && variantImages(selectedVariant).length === 0}
            />
          </div>

          {/* ── Type ──
              justify-end is the composition: the button's baseline lands on
              the thumbnail strip's, rather than the column starting level
              with the top of the photograph. */}
          <div className="col-span-12 lg:col-span-4 lg:col-start-8 flex flex-col justify-end">
            <h1 className="text-[20px] sm:text-[22px] tracking-[0.01em] uppercase text-ink">
              {name}
            </h1>
            <p className="mt-1.5 text-[18px] text-ink tabular-nums">{formatPrice(finalPrice, locale)}</p>

            {product.tags && product.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center h-[22px] px-3 rounded-full border border-ink text-[10px] tracking-[0.12em] uppercase text-ink"
                  >
                    {tagName(tag, locale)}
                  </span>
                ))}
              </div>
            )}

            {Object.keys(byType).length > 0 && (
              <div ref={optionsRef} className="mt-7 space-y-6">
                {Object.entries(byType).map(([type, items]) => {
                  // Swatches only where the options actually carry colours; a
                  // group of sizes would otherwise be a row of identical dots.
                  const asSwatches = items.some((v) => v.color)
                  const chosen = items.find((v) => v.id === selectedVariant?.id)
                  // Many short options (numbered pieces) in even rows of at
                  // most seven, so they line up in columns: 13 is 7 + 6, 10 is
                  // 5 + 5. One long line of numbers read as a sequence, not a
                  // choice. Longer names keep wrapping as they fit.
                  const rows = Math.ceil(items.length / 7)
                  const asGrid = !asSwatches && rows > 1 && items.every((v) => v.value.trim().length <= 3)
                  // On a phone, past PHONE_MAX_OPTIONS the rest wait behind
                  // "Ver todas…" until opened. The chosen one always shows.
                  const overflow = items.length > PHONE_MAX_OPTIONS
                  const open = Boolean(allShown[type])
                  const groupId = `options-${type.replace(/[^a-zA-Z0-9_-]/g, '-')}`
                  const tucked = (i: number, isSelected: boolean) =>
                    overflow && !open && i >= PHONE_MAX_OPTIONS && !isSelected ? 'max-lg:hidden' : ''

                  return (
                    <div key={type}>
                      {/* A colour dot has no words, so the chosen one is named
                          above the row. Options that are words (a number, a
                          fabric) already say which is chosen by its underline,
                          and naming it again above only repeated it. */}
                      {/* Before any is chosen, the same line asks for one, in
                          red once "Adicionar ao cesto" was pressed first
                          (mustChoose; a new element, so it is announced). */}
                      {asSwatches &&
                        (chosen || selectedVariant ? (
                          <p className="text-[15px] text-ink mb-1.5">
                            {chosen?.value ?? items[0]?.label ?? type}
                          </p>
                        ) : mustChoose ? (
                          <p key="must" role="alert" className="text-[15px] text-[#B3261E] mb-1.5">
                            {t.product.chooseColour}
                          </p>
                        ) : (
                          <p className="text-[15px] text-ink-muted mb-1.5">{t.product.chooseColour}</p>
                        ))}

                      {/* Every option is at least 44px square to the finger,
                          the size a tap can be trusted to land on. The dots
                          and words inside stay smaller; the extra is air
                          between them. Swatches are pulled left by the air
                          round the first dot, so the dot lines up with the
                          name above. */}
                      <div
                        id={groupId}
                        role="group"
                        aria-label={items[0]?.label || type}
                        className={
                          asSwatches
                            ? '-ml-1.5 flex flex-wrap'
                            : asGrid
                              ? 'grid w-fit justify-items-start'
                              : 'flex flex-wrap gap-x-5'
                        }
                        style={asGrid ? { gridTemplateColumns: `repeat(${Math.ceil(items.length / rows)}, 2.75rem)` } : undefined}
                      >
                        {items.map((v, i) => {
                          const isSelected = selectedVariant?.id === v.id
                          const outOfStock = !variantAvailable(v)

                          if (asSwatches) {
                            return (
                              <button
                                key={v.id}
                                onClick={() => !outOfStock && handleVariantChange(v)}
                                disabled={outOfStock}
                                aria-pressed={isSelected}
                                // A colour alone tells a screen reader nothing.
                                aria-label={outOfStock ? `${v.value} (${t.product.outOfStock})` : v.value}
                                title={v.value}
                                className={`group grid place-items-center size-11 transition-[scale] duration-150 active:scale-[0.92] ${
                                  outOfStock ? 'cursor-not-allowed' : ''
                                } ${tucked(i, isSelected)}`}
                              >
                                {/* 32px on a phone, 28px with a mouse. */}
                                <span
                                  aria-hidden
                                  className={`size-8 lg:size-7 rounded-full transition-[box-shadow,opacity] duration-150 ${
                                    outOfStock ? 'opacity-30' : 'group-hover:opacity-80'
                                  } ${
                                    isSelected
                                      ? 'ring-1 ring-ink ring-offset-2 ring-offset-paper'
                                      : 'ring-1 ring-[oklch(0_0_0/0.15)]'
                                  }`}
                                  style={{ backgroundColor: v.color ?? '#D9D9D9' }}
                                />
                              </button>
                            )
                          }

                          return (
                            <button
                              key={v.id}
                              onClick={() => !outOfStock && handleVariantChange(v)}
                              disabled={outOfStock}
                              aria-pressed={isSelected}
                              className={`group inline-flex items-center min-h-11 text-[14px] leading-none transition-[color,scale] duration-150 active:scale-[0.96] ${tucked(i, isSelected)} ${
                                asGrid ? 'w-11' : ''
                              } ${
                                outOfStock
                                  ? 'text-ink-faint line-through cursor-not-allowed'
                                  : isSelected
                                  ? 'text-ink'
                                  : 'text-ink-muted hover:text-ink'
                              }`}
                            >
                              {/* The rule sits under the word, not at the
                                  foot of the taller tap area. */}
                              <span className="relative pb-1">
                                {v.value}
                                {!outOfStock && (
                                  <span
                                    aria-hidden
                                    className={`pointer-events-none absolute left-0 -bottom-px h-px w-full bg-current origin-left transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
                                      isSelected ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                                    }`}
                                  />
                                )}
                              </span>
                            </button>
                          )
                        })}
                      </div>

                      {/* Phones only: the way to the rest, and back. */}
                      {overflow && (
                        <button
                          type="button"
                          onClick={() => setAllShown((s) => ({ ...s, [type]: !open }))}
                          aria-expanded={open}
                          aria-controls={groupId}
                          className="lg:hidden inline-flex items-center min-h-11 text-[13px] text-ink underline underline-offset-4 hover:text-ink-muted active:opacity-50 transition-[color,opacity] duration-150"
                        >
                          {open
                            ? t.product.fewerOptions
                            : interpolate(asSwatches ? t.product.allColours : t.product.allOptions, { count: items.length })}
                        </button>
                      )}

                      {chosen && chosen.price_modifier !== 0 && (
                        <p className="text-[12px] text-ink-muted mt-2.5 tabular-nums">
                          {chosen.price_modifier < 0 ? '-' : '+'}
                          {formatPrice(Math.abs(chosen.price_modifier), locale)}
                        </p>
                      )}
                    </div>
                  )
                })}

                {/* Options that are words (a number, a fabric) have no line
                    above them: after "Adicionar ao cesto" with none chosen,
                    it is said under them. Colours say it above (asSwatches). */}
                {mustChoose && !selectedVariant && !variants.some((v) => v.color) && (
                  <p role="alert" className="-mt-3 text-[13px] text-[#B3261E]">
                    {t.product.chooseOption}
                  </p>
                )}
              </div>
            )}

            {/* In the site's language: the English description on the
                English site, or the Portuguese while she has not written one. */}
            {description && (
              <p className="mt-7 text-[16px] text-ink leading-[1.35] whitespace-pre-line">
                {description}
              </p>
            )}

            <div className="mt-9 flex items-stretch gap-3">
              {/* Once the piece is in the cart the button says so, in the
                  muted ink, and opens the cart instead of adding again. */}
              {soldOut && !inCart ? (
                // Nothing left to add: the words stand where the button was.
                <p className="flex-1 h-[47px] inline-flex items-center justify-center border border-border text-[13px] tracking-[0.08em] uppercase text-ink-muted">
                  {t.product.soldOut}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className={`flex-1 h-[47px] inline-flex items-center justify-center gap-2 border text-[13px] tracking-[0.08em] uppercase transition-[background-color,border-color,color,scale] duration-150 active:scale-[0.98] ${
                    inCart
                      ? 'border-border text-ink-muted hover:border-ink hover:text-ink'
                      : 'border-ink text-ink hover:bg-ink hover:text-paper'
                  }`}
                >
                  {inCart && <Check size={14} strokeWidth={1.75} aria-hidden />}
                  {inCart ? t.product.inCart : t.product.addToCart}
                </button>
              )}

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

            {/* Set ragged right: justified at this size and measure it opened
                uneven gaps between words. */}
            <p className="mt-5 text-[12px] text-ink leading-[1.6] whitespace-pre-line">
              {t.product.craftNote}
            </p>
          </div>
        </div>
      </div>

      <Lightbox
        images={viewable}
        index={viewing}
        onIndex={view}
        onClose={() => setViewing(null)}
        alt={name}
      />
    </>
  )
}
