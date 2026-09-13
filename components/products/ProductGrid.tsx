'use client'

import { useState, useMemo } from 'react'
import { ProductCard } from './ProductCard'
import { CollectionCard } from './CollectionCard'
import { priceFrom } from '@/lib/products'
import { CategoryFilter } from './CategoryFilter'
import { SearchBar } from './SearchBar'
import { useT } from '@/components/i18n/I18nProvider'
import type { Collection, Product, Tag } from '@/types'

interface ProductGridProps {
  /** Every buyable product, including those inside coleções. */
  products: Product[]
  /** Coleções, shown as a row above the catalogue, with their products loaded. */
  collections?: Collection[]
  tags: Tag[]
}

export function ProductGrid({ products, collections = [], tags }: ProductGridProps) {
  const [search, setSearch] = useState('')
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const { t } = useT()

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.description?.toLowerCase().includes(search.toLowerCase())

      const matchesTag =
        !activeTag || p.tags?.some((t) => t.slug === activeTag)

      return matchesSearch && matchesTag
    })
  }, [products, search, activeTag])

  // The coleção row is a browsing aid, not a result set. Once someone is
  // searching or filtering it would just be noise beside the matches.
  const showCollections = collections.length > 0 && !search && !activeTag

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        <CategoryFilter tags={tags} selected={activeTag} onChange={setActiveTag} />
        <div className="sm:ml-auto">
          <SearchBar value={search} onChange={setSearch} />
        </div>
      </div>

      {showCollections && (
        <div className="mb-14">
          <p className="text-[11px] font-semibold tracking-widest uppercase text-[#5C4030] mb-4">
            {t.shop.collectionsTitle}
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
            {collections.map((c) => (
              <CollectionCard
                key={c.id}
                collection={c}
                from={priceFrom(c.products ?? [])}
                count={c.products?.length ?? 0}
              />
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-[#8C7D67] text-sm tracking-wide">{t.shop.noResults}</p>
        </div>
      ) : (
        <div>
          {showCollections && (
            <p className="text-[11px] font-semibold tracking-widest uppercase text-[#5C4030] mb-4">
              {t.shop.allProducts}
            </p>
          )}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
