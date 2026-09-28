'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Heart } from 'lucide-react'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { useIsMounted } from '@/lib/hooks/useIsMounted'
import type { Product } from '@/types'

interface ProductCardProps {
  product: Product
}

/**
 * A card is a sheet of paper on the ground, captioned under a hairline -
 * the same construction as the designer's showcase frames, shrunk to grid
 * size. No dark well behind the photograph any more: the product sits on
 * white, and the only colour on the card comes from the photograph itself.
 */
export function ProductCard({ product }: ProductCardProps) {
  const { addItem, removeItem, hasItem } = useWishlistStore()
  const mounted = useIsMounted()
  const image = product.images[0] ?? null
  const wished = mounted && hasItem(product.id)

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
    <Link href={`/products/${product.slug}`} className="group block bg-paper">
      <div className="relative aspect-[4/5] overflow-hidden bg-[#EFEFEF]">
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-ink-faint text-[10px]">Sem imagem</span>
          </div>
        )}

        {/* Keeps the photograph's edge from dissolving into the paper. */}
        <span
          aria-hidden
          className="absolute inset-0 pointer-events-none outline outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]"
        />

        <button
          onClick={toggleWishlist}
          aria-label={wished ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          aria-pressed={wished}
          className="group/wish absolute top-2.5 right-2.5 w-7 h-7 flex items-center justify-center bg-paper/85 backdrop-blur-[2px] transition-[background-color,scale] duration-150 hover:bg-paper active:scale-[0.96]"
        >
          <Heart
            size={13}
            strokeWidth={1.5}
            className={`transition-colors duration-150 ${
              wished ? 'fill-ink stroke-ink' : 'stroke-ink-muted group-hover/wish:stroke-ink'
            }`}
          />
        </button>
      </div>

      <div className="px-3 pt-2.5 pb-3.5 border-t border-rule/30 flex items-baseline justify-between gap-3">
        <p className="text-[12px] text-ink tracking-[0.02em] truncate">{product.name}</p>
        <p className="text-[12px] text-ink-muted tabular-nums flex-shrink-0">
          €{product.price.toFixed(2)}
        </p>
      </div>
    </Link>
  )
}
