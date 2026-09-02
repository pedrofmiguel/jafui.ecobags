'use client'

import { useState, useMemo } from 'react'
import { ProductCard } from './ProductCard'
import { CategoryFilter } from './CategoryFilter'
import { SearchBar } from './SearchBar'
import { useT } from '@/components/i18n/I18nProvider'
import type { Product, Tag } from '@/types'

interface ProductGridProps {
  /** Flattened and buyable: loose products plus those inside categorias. */
  products: Product[]
  /** Categorias, shown as a row above the catalogue. */
  categories?: Product[]
  tags: Tag[]
}

export function ProductGrid({ products, categories = [], tags }: ProductGridProps) {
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

  // The categoria row is a browsing aid, not a result set. Once someone is
  // searching or filtering it would just be noise beside the matches.
  const showCategories = categories.length > 0 && !search && !activeTag

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        <CategoryFilter tags={tags} selected={activeTag} onChange={setActiveTag} />
        <div className="sm:ml-auto">
          <SearchBar value={search} onChange={setSearch} />
        </div>
      </div>

      {showCategories && (
        <div className="mb-14">
          <p className="text-[11px] font-semibold tracking-widest uppercase text-[#5C4030] mb-4">
            {t.shop.categoriesTitle}
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
            {categories.map((c) => (
              <ProductCard key={c.id} product={c} />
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
          {showCategories && (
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
