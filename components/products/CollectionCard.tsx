'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useT } from '@/components/i18n/I18nProvider'
import type { Collection } from '@/types'

interface CollectionCardProps {
  collection: Collection
  count: number
}

/**
 * Same silhouette as a ProductCard so the two sit together in one grid, but
 * with no wishlist heart: a coleção is not a thing you can save or buy.
 *
 * The count moves out of a badge stuck on the photograph and into the
 * caption, where the new brand keeps its labels.
 */
export function CollectionCard({ collection, count }: CollectionCardProps) {
  const { t } = useT()

  return (
    <Link href={`/collections/${collection.slug}`} className="group block bg-paper">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#EFEFEF]">
        {collection.image ? (
          <Image
            src={collection.image}
            alt={collection.name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-ink-faint text-[10px]">{t.product.noImage}</span>
          </div>
        )}

        <span
          aria-hidden
          className="absolute inset-0 pointer-events-none outline outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]"
        />
      </div>

      <div className="px-3 pt-2.5 pb-3.5 border-t border-rule/30 flex items-baseline justify-between gap-3">
        <p className="text-[12px] text-ink tracking-[0.02em] truncate">{collection.name}</p>
        <p className="text-[12px] text-ink-faint tabular-nums flex-shrink-0">
          {count} {count === 1 ? t.shop.oneProduct : t.shop.manyProducts}
        </p>
      </div>
    </Link>
  )
}
