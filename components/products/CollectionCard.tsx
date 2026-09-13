'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useT } from '@/components/i18n/I18nProvider'
import type { Collection } from '@/types'

interface CollectionCardProps {
  collection: Collection
  /** Cheapest active product in it, or null when it holds nothing yet. */
  from: number | null
  count: number
}

/**
 * Same silhouette as a ProductCard so the two sit together in one grid, but
 * with no wishlist heart: a coleção is not a thing you can save or buy.
 */
export function CollectionCard({ collection, from, count }: CollectionCardProps) {
  const { t } = useT()

  return (
    <Link href={`/collections/${collection.slug}`} className="group block">
      <div className="relative aspect-[3/4] bg-[#0D0D0D] overflow-hidden">
        {collection.image ? (
          <Image
            src={collection.image}
            alt={collection.name}
            fill
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-[#D4C4A8]/40 text-[10px] tracking-widest uppercase">Sem imagem</span>
          </div>
        )}

        <span className="absolute top-2 left-2 bg-[#F0E8D8] text-[#0D0D0D] text-[9px] tracking-widest uppercase px-2 py-0.5 font-bold">
          {count} {count === 1 ? t.shop.oneProduct : t.shop.manyProducts}
        </span>

        <div className="absolute inset-2 border border-dashed border-white/0 group-hover:border-white/20 transition-all duration-500 pointer-events-none" />
      </div>

      <div className="mt-3 flex items-start justify-between gap-2">
        <p className="text-[11px] tracking-widest uppercase text-[#0D0D0D] font-black truncate">
          {collection.name}
        </p>
        {from !== null && (
          <p className="text-[11px] tracking-wide text-[#0D0D0D]/60 flex-shrink-0">
            <span className="mr-1">{t.shop.priceFrom}</span>€{from.toFixed(2)}
          </p>
        )}
      </div>
    </Link>
  )
}
