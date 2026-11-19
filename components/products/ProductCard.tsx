'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Heart } from 'lucide-react'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { useIsMounted } from '@/lib/hooks/useIsMounted'
import { useT } from '@/components/i18n/I18nProvider'
import type { Product } from '@/types'
import { formatPrice } from '@/lib/format'
import { isSoldOut } from '@/lib/products'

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

/**
 * A card is a sheet of paper on the ground, captioned under a hairline -
 * the same construction as the designer's showcase frames, shrunk to grid
 * size. No dark well behind the photograph any more: the product sits on
 * white, and the only colour on the card comes from the photograph itself.
 */
export function ProductCard({ product, surface = 'paper' }: ProductCardProps) {
  const s = SURFACE[surface]
  const { t, locale } = useT()
  const { addItem, removeItem, hasItem } = useWishlistStore()
  const mounted = useIsMounted()
  const image = product.images[0] ?? null
  const wished = mounted && hasItem(product.id)
  // Nothing left of it: still shown, greyed out, so the work stays visible.
  const soldOut = isSoldOut(product)

  function toggleWishlist(e: React.MouseEvent) {
    e.preventDefault()
    if (wished) {
      removeItem(product.id)
    } else {
      addItem({
        product_id: product.id,
        name: product.name,
        price: product.price,
        image: image ?? '',
        slug: product.slug,
      })
    }
  }

  return (
    <Link href={`/products/${product.slug}`} className={`group block ${s.card}`}>
      <div className={`relative aspect-[4/3] overflow-hidden ${s.well}`}>
        {image ? (
          <Image
            src={image}
            alt={product.name}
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
        className={`pt-3 pb-3.5 border-t flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3 ${
          soldOut ? 'text-ink-muted' : 'text-ink'
        } ${s.caption}`}
      >
        <p className="text-[15px] sm:text-[16px] font-semibold line-clamp-2 sm:line-clamp-1">{product.name}</p>
        <p className="text-[15px] sm:text-[16px] font-medium tabular-nums flex-shrink-0">
          {formatPrice(product.price, locale)}
        </p>
      </div>
    </Link>
  )
}
