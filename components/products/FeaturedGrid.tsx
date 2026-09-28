'use client'

import Link from 'next/link'
import { ProductCard } from './ProductCard'
import { CollectionCard } from './CollectionCard'
import { useT } from '@/components/i18n/I18nProvider'
import type { Collection, Product } from '@/types'

interface FeaturedGridProps {
  products: Product[]
  /** Featured coleções, with their products loaded for count and price. */
  collections?: Collection[]
}

/**
 * The front-page showcase. Deliberately has no search or filters — those
 * belong on the full catalogue at /products, which this links out to.
 */
export function FeaturedGrid({ products, collections = [] }: FeaturedGridProps) {
  const { t } = useT()

  if (products.length === 0 && collections.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-ink-muted text-[13px]">{t.shop.noResults}</p>
      </div>
    )
  }

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
        {collections.map((c) => (
          <CollectionCard
            key={c.id}
            collection={c}
            count={c.products?.length ?? 0}
          />
        ))}
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>

      <div className="mt-12 text-center">
        <Link
          href="/products"
          className="inline-block border border-ink text-ink text-[12px] px-8 py-3 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
        >
          {t.shop.allProducts}
        </Link>
      </div>
    </div>
  )
}
