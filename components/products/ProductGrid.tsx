'use client'

import { useState, useMemo } from 'react'
import { ProductCard } from './ProductCard'
import { CategoryFilter } from './CategoryFilter'
import { SearchBar } from './SearchBar'
import { useT } from '@/components/i18n/I18nProvider'
import type { Product, Tag } from '@/types'

interface ProductGridProps {
  products: Product[]
  tags: Tag[]
}

export function ProductGrid({ products, tags }: ProductGridProps) {
  const [search, setSearch] = useState('')
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const { t } = useT()

  const filtered = useMemo(() => {
    // Without a search term the grid shows only top-level entries, so a
    // categoria stands in for what is filed under it. A search has to reach
    // inside those categorias too, or a product would become unfindable the
    // moment it was filed under one.
    const pool = search
      ? [...products, ...products.flatMap((p) => p.children ?? [])]
      : products

    return pool.filter((p) => {
      const matchesSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.description?.toLowerCase().includes(search.toLowerCase())

      const matchesTag =
        !activeTag || p.tags?.some((t) => t.slug === activeTag)

      return matchesSearch && matchesTag
    })
  }, [products, search, activeTag])

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        <CategoryFilter tags={tags} selected={activeTag} onChange={setActiveTag} />
        <div className="sm:ml-auto">
          <SearchBar value={search} onChange={setSearch} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-[#8C7D67] text-sm tracking-wide">{t.shop.noResults}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}
