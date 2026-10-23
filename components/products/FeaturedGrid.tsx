'use client'

import Link from 'next/link'
import { ProductCard } from './ProductCard'
import { CollectionCard } from './CollectionCard'
import { useT } from '@/components/i18n/I18nProvider'
import type { Collection, Product } from '@/types'

interface FeaturedGridProps {
  /** Only used as a fallback, when no coleção is featured at all. */
  products: Product[]
  /** Featured coleções, with their products loaded for the count. */
  collections?: Collection[]
  /** The ground it sits on. See ProductCard. */
  surface?: 'paper' | 'sand'
}

/**
 * The front-page showcase. Deliberately has no search or filters: this is a
 * way in to the work, and the catalogue it links out to at /products is where
 * finding a specific thing belongs.
 */
export function FeaturedGrid({ products, collections = [], surface = 'paper' }: FeaturedGridProps) {
  const { t } = useT()

  if (products.length === 0 && collections.length === 0) {
    return <p className="py-24 text-center text-[13px] text-ink-muted">{t.shop.noResults}</p>
  }

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10">
        {collections.map((c) => (
          <CollectionCard key={c.id} collection={c} count={c.products?.length ?? 0} />
        ))}
        {products.map((p) => (
          <ProductCard key={p.id} product={p} surface={surface} />
        ))}
      </div>

      <div className="mt-16 flex justify-center">
        <Link
          href="/products"
          // Dashed, echoing the mark's own border, as the frames draw it.
          className="inline-block border border-dashed border-ink text-ink text-[12px] tracking-[0.18em] uppercase px-10 py-3.5 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
        >
          {t.shop.allProducts}
        </Link>
      </div>
    </div>
  )
}
