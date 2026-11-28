'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Heart } from 'lucide-react'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { useIsMounted } from '@/lib/hooks/useIsMounted'
import { useT } from '@/components/i18n/I18nProvider'
import { interpolate } from '@/lib/i18n/dictionaries'
import type { Product, ProductVariant } from '@/types'
import { formatPrice } from '@/lib/format'
import { isSoldOut, productName, sortVariants, variantAvailable, variantImages } from '@/lib/products'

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
  const image = product.images[0] ?? null
  const name = productName(product, locale)
  const wished = mounted && hasItem(product.id)
  // Nothing left of it: still shown, greyed out, so the work stays visible.
  const soldOut = isSoldOut(product)

  const variants = sortVariants(product.variants ?? [])
  // As on the piece's page: when any option has a colour, all show as dots.
  // A piece with one option has nothing to choose, so no lone dot.
  const dots = variants.length > 1 && variants.some((v) => v.color) ? variants : []
  const second = soldOut ? null : secondPhoto(product, image)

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
          {image ? (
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
