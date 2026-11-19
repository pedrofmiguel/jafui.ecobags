import Link from 'next/link'
import { ProductCard } from './ProductCard'
import { getT } from '@/lib/i18n/server'
import { withVariants } from '@/lib/products'
import type { Product } from '@/types'

/**
 * What a product link shows once the piece is gone. Every piece is one of a
 * kind, so each sale leaves a dead link behind in someone's favourites, a
 * shared message or a search result. Rather than landing on the home page
 * with no word of why, the visitor is told the piece has been sold and
 * offered pieces like it and the way to the Loja.
 */
export async function UnavailablePiece({ pieces }: { pieces: Product[] }) {
  const t = await getT()

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-32 pb-24 sm:pb-32">
      <div className="rise max-w-[52ch]">
        <p className="text-[12px] text-ink-muted mb-4">{t.unavailable.eyebrow}</p>
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-5 text-balance">
          {t.unavailable.title}
        </h1>
        <p className="text-[15px] text-ink-muted leading-[1.6] mb-10">{t.unavailable.body}</p>
        <Link
          href="/products"
          className="inline-block border border-ink text-ink text-[13px] px-10 py-3.5 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
        >
          {t.unavailable.shop}
        </Link>
      </div>

      {pieces.length > 0 && (
        <section className="rise mt-20 sm:mt-28" style={{ animationDelay: '100ms' }}>
          <h2 className="text-[22px] sm:text-[26px] tracking-[-0.02em] text-ink mb-8">{t.unavailable.similar}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-10">
            {pieces.map((p) => (
              <ProductCard key={p.id} product={withVariants(p)} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
