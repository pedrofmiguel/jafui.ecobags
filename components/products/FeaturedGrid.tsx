'use client'

import Link from 'next/link'
import { ProductCard } from './ProductCard'
import { useT } from '@/components/i18n/I18nProvider'
import type { Product } from '@/types'

interface FeaturedGridProps {
  products: Product[]
}

/**
 * The front-page showcase. Deliberately has no search or filters — those
 * belong on the full catalogue at /products, which this links out to.
 */
export function FeaturedGrid({ products }: FeaturedGridProps) {
  const { t } = useT()

  if (products.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-[#8C7D67] text-sm tracking-wide">{t.shop.noResults}</p>
      </div>
    )
  }

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>

      <div className="mt-12 text-center">
        <Link
          href="/products"
          className="inline-block border-2 border-[#5C4030] text-ink text-[11px] font-semibold tracking-widest uppercase px-8 py-3.5 hover:bg-ink hover:text-[#F7F3EE] hover:border-ink transition-colors"
        >
          {t.shop.allProducts}
        </Link>
      </div>
    </div>
  )
}
