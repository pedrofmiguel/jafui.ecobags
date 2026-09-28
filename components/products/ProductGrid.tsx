'use client'

import { useState, useMemo } from 'react'
import { ProductCard } from './ProductCard'
import { CollectionCard } from './CollectionCard'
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
      {/* Controls sit on one rule, so the filters and the search read as the
          same band of tools rather than two separate widgets. */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-8 pb-5 border-b border-border">
        <CategoryFilter tags={tags} selected={activeTag} onChange={setActiveTag} />
        <div className="sm:ml-auto sm:w-64">
          <SearchBar value={search} onChange={setSearch} />
        </div>
      </div>

      {showCollections && (
        <section className="pt-12">
          {/* The one label on this page. The grid below it needs no second
              heading: after the coleções, products are self-evidently
              products. */}
          <p className="text-[11px] text-ink-faint mb-5">{t.shop.collectionsTitle}</p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10">
            {collections.map((c) => (
              <CollectionCard key={c.id} collection={c} count={c.products?.length ?? 0} />
            ))}
          </div>
        </section>
      )}

      {filtered.length === 0 ? (
        <p className="py-32 text-center text-[13px] text-ink-muted">{t.shop.noResults}</p>
      ) : (
        <section className={showCollections ? 'pt-16' : 'pt-12'}>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
