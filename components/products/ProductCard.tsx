'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Heart } from 'lucide-react'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { useIsMounted } from '@/lib/hooks/useIsMounted'
import { useT } from '@/components/i18n/I18nProvider'
import { interpolate } from '@/lib/i18n/dictionaries'
import type { Product, ProductVariant } from '@/types'
import { formatPrice } from '@/lib/format'
import { isSoldOut, leadImage, productName, sortVariants, variantAvailable, variantImages } from '@/lib/products'

interface ProductCardProps {
  product: Product
  /**
   * The ground the card sits on. 'paper' is the white site; 'sand' is the
   * front page, where a white card would read as a patch, so the card goes
   * clear and takes the sand page's well, ink and hairline.
   */
  surface?: 'paper' | 'sand'
}

const SURFACE = {
  paper: {
    card: 'bg-paper',
    well: 'bg-[#EFEFEF]',
    caption: 'border-rule/30',
  },
  sand: {
    card: '',
    well: 'bg-jf-card',
    caption: 'border-jf-sand-line',
  },
}

/** Colour dots shown under a card before the rest are counted ("+3"). */
const MAX_DOTS = 5

/**
 * A second photograph for the hover: the product's next one, or else the
 * first photograph of a variant that is not the one already showing.
 */
/** The most photographs a card swipes through on a phone. */
const MAX_SWIPE = 5

/**
 * The photographs a card swipes through on a phone: the piece's own, then
 * the first of each colour in the dots' order, without repeats, at most
 * MAX_SWIPE.
 */
function swipePhotos(product: Product, first: string | null, variants: ProductVariant[]): string[] {
  const all = [first, ...product.images.slice(1), ...variants.map((v) => variantImages(v)[0])]
  return [...new Set(all.filter((src): src is string => Boolean(src)))].slice(0, MAX_SWIPE)
}

function secondPhoto(product: Product, first: string | null): string | null {
  const candidates = [...product.images.slice(1), ...(product.variants ?? []).map((v) => variantImages(v)[0])]
  return candidates.find((src) => src && src !== first) ?? null
}

/**
 * A card is a sheet of paper on the ground, captioned under a hairline -
 * the same construction as the designer's showcase frames, shrunk to grid
 * size. No dark well behind the photograph any more: the product sits on
 * white, and the only colour on the card comes from the photograph itself.
 *
 * Two things say there is more to a piece than its first photograph: a
 * pointer over the card shows a second one, and a piece that comes in
 * options says so under its name, with its colours as dots (each opens the
 * piece on that colour, and a pointer over one shows it) or, when the
 * options are not colours, how many there are.
 */
export function ProductCard({ product, surface = 'paper' }: ProductCardProps) {
  const s = SURFACE[surface]
  const { t, locale } = useT()
  const { addItem, removeItem, hasItem } = useWishlistStore()
  const mounted = useIsMounted()
  // The product's first photograph, or a colour's when it has none of its own.
  const image = leadImage(product)
  const name = productName(product, locale)
  const wished = mounted && hasItem(product.id)
  // Nothing left of it: still shown, greyed out, so the work stays visible.
  const soldOut = isSoldOut(product)

  const variants = sortVariants(product.variants ?? [])
  // As on the piece's page: when any option has a colour, all show as dots.
  // A piece with one option has nothing to choose, so no lone dot.
  const dots = variants.length > 1 && variants.some((v) => v.color) ? variants : []
  const second = soldOut ? null : secondPhoto(product, image)
  // On a phone, which has no pointer to come over the card, the photograph
  // swipes sideways instead (client, 30 Nov 2026). A sold piece keeps its one.
  const photos = soldOut || !image ? [] : swipePhotos(product, image, variants)
  const swipes = photos.length > 1
  // The other photographs are only fetched once a finger first touches the
  // card, as a mouse arms the second one: their frames are there from the
  // start, so the track can be swiped at once.
  const [touched, setTouched] = useState(false)
  const [shown, setShown] = useState(0)
  const track = useRef<HTMLDivElement>(null)

  // The second photograph is only fetched once a pointer first comes over
  // the card, so a page of cards does not download every piece twice.
  const [armed, setArmed] = useState(false)
  // The colour dot a pointer is over: its photograph replaces the card's.
  const [previewing, setPreviewing] = useState<ProductVariant | null>(null)
  const preview = previewing && !soldOut ? variantImages(previewing)[0] ?? null : null

  function toggleWishlist(e: React.MouseEvent) {
    e.preventDefault()
    if (wished) {
      removeItem(product.id)
    } else {
      addItem({
        product_id: product.id,
        name: product.name,
        name_en: product.name_en,
        price: product.price,
        image: image ?? '',
        slug: product.slug,
      })
    }
  }

  const href = `/products/${product.slug}`

  return (
    <div
      className={`group ${s.card}`}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse' && second) setArmed(true)
      }}
    >
      <Link href={href} className="block">
        <div className={`relative aspect-[4/3] overflow-hidden ${s.well}`}>
          {image && swipes ? (
            // The browser's own sideways scroll, snapping a photograph at a
            // time; a tap that does not swipe still opens the piece. With a
            // mouse it cannot scroll, and the hover shows the second one.
            <div
              ref={track}
              onTouchStart={() => setTouched(true)}
              onScroll={() => {
                const el = track.current
                if (el?.clientWidth) setShown(Math.round(el.scrollLeft / el.clientWidth))
              }}
              className="absolute inset-0 flex overflow-x-auto overscroll-x-contain snap-x snap-mandatory scrollbar-none [@media(hover:hover)]:overflow-hidden"
            >
              {photos.map((src, i) => (
                <div key={src} aria-hidden={i > 0 ? true : undefined} className="relative w-full h-full shrink-0 snap-center snap-always">
                  {(i === 0 || touched) && (
                    <Image
                      src={src}
                      alt={i === 0 ? name : ''}
                      fill
                      loading={i === 0 ? undefined : 'eager'}
                      sizes="(max-width: 768px) 50vw, 25vw"
                      draggable={false}
                      className="object-cover select-none transition-transform duration-300 ease-out motion-reduce:transition-none group-hover:scale-[1.03]"
                    />
                  )}
                </div>
              ))}
            </div>
          ) : image ? (
            <Image
              src={image}
              alt={name}
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className={`object-cover transition-transform duration-300 ease-out motion-reduce:transition-none ${
                soldOut ? 'grayscale opacity-45' : 'group-hover:scale-[1.03]'
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-ink-faint text-[10px]">{t.product.noImage}</span>
            </div>
          )}

          {/* The second photograph, faded in over the first while a pointer
              is on the card. Tailwind's hover variants only apply where the
              device can hover, so a phone never gets stuck on it. */}
          {armed && second && (
            <Image
              src={second}
              alt=""
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className="object-cover opacity-0 transition-[opacity,scale] duration-300 ease-out group-hover:opacity-100 group-hover:scale-[1.03] motion-reduce:transition-none"
            />
          )}

          {preview && (
            <Image
              key={preview}
              src={preview}
              alt=""
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className="object-cover scale-[1.03]"
            />
          )}

          {/* Where the swipe is: one small dot per photograph, phones only,
              on a pale pill so they read on a dark photograph as on a light one. */}
          {swipes && (
            <span aria-hidden className="[@media(hover:hover)]:hidden absolute bottom-2 inset-x-0 flex justify-center pointer-events-none">
              <span className="flex gap-1 rounded-full bg-paper/85 px-1.5 py-1">
                {photos.map((src, i) => (
                  <span
                    key={src}
                    className={`size-[5px] rounded-full transition-colors duration-200 ${i === shown ? 'bg-ink' : 'bg-ink/30'}`}
                  />
                ))}
              </span>
            </span>
          )}

          {soldOut && (
            <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="bg-paper px-3 py-1.5 text-[11px] sm:text-[12px] tracking-[0.14em] uppercase text-ink">
                {t.product.soldOut}
              </span>
            </span>
          )}

          <button
            onClick={toggleWishlist}
            aria-label={wished ? t.product.removeFromWishlist : t.product.saveToWishlist}
            aria-pressed={wished}
            className="absolute top-2.5 right-2.5 w-8 h-8 flex items-center justify-center bg-paper/90 backdrop-blur-[2px] transition-[background-color,scale] duration-150 hover:bg-paper active:scale-[0.96]"
          >
            <Heart
              size={15}
              strokeWidth={1.75}
              className={`stroke-ink transition-colors duration-150 ${wished ? 'fill-ink' : ''}`}
            />
          </button>
        </div>

        {/* Flush with the photograph's edges, in black on either ground, and
            heavy enough to hold up under the photograph: inset, grey and 12px,
            the name and price were hard to read. In the phone's two columns
            the name takes up to two lines with the price under it, since one
            line beside the price cut most names short. */}
        <div
          className={`pt-3 border-t flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3 ${
            soldOut ? 'text-ink-muted' : 'text-ink'
          } ${s.caption} ${dots.length || variants.length > 1 ? 'pb-1.5' : 'pb-3.5'}`}
        >
          <p className="text-[15px] sm:text-[16px] font-semibold line-clamp-2 sm:line-clamp-1">{name}</p>
          <p className="text-[15px] sm:text-[16px] font-medium tabular-nums flex-shrink-0">
            {formatPrice(product.price, locale)}
          </p>
        </div>

        {/* Options that are not colours: how many there are. */}
        {!dots.length && variants.length > 1 && (
          <p className="pb-3.5 text-[13px] text-ink-muted">
            {interpolate(t.product.options, { count: variants.length })}
          </p>
        )}
      </Link>

      {/* Colours: one dot each, linking to the piece opened on that colour.
          Outside the card's link, since a link cannot hold links. */}
      {dots.length > 0 && (
        <div className="pb-3 flex flex-wrap items-center gap-0.5 -ml-1" onPointerLeave={() => setPreviewing(null)}>
          {dots.slice(0, MAX_DOTS).map((v) => {
            const available = variantAvailable(v)
            return (
              <Link
                key={v.id}
                href={`${href}?v=${encodeURIComponent(v.id)}`}
                aria-label={`${name}: ${v.value}`}
                title={v.value}
                onPointerEnter={() => setPreviewing(v)}
                onFocus={() => setPreviewing(v)}
                onBlur={() => setPreviewing(null)}
                // The hit area is the 24px link; the dot inside it is 14px.
                className="group/dot w-6 h-6 flex items-center justify-center"
              >
                <span
                  className={`block w-3.5 h-3.5 rounded-full ring-1 transition-[box-shadow,opacity] duration-150 ${
                    previewing?.id === v.id ? 'ring-ink ring-offset-1 ring-offset-paper' : 'ring-[oklch(0_0_0/0.15)] group-hover/dot:ring-ink'
                  } ${available ? '' : 'opacity-30'}`}
                  style={{ backgroundColor: v.color ?? '#D9D9D9' }}
                />
              </Link>
            )
          })}
          {dots.length > MAX_DOTS && (
            <Link href={href} tabIndex={-1} className="pl-1 text-[12px] text-ink-muted tabular-nums hover:text-ink">
              +{dots.length - MAX_DOTS}
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
