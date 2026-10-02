import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { ProductCard } from '@/components/products/ProductCard'
import { getT } from '@/lib/i18n/server'
import type { Collection, Product } from '@/types'

export const revalidate = 60

/** Products shown beside a coleção before you have to open it. */
const PREVIEW = 4

/**
 * The Loja is a stack of coleções, one per row: the name, her description,
 * then a band whose first cell is the coleção's cover and whose remaining
 * cells are a few of its pieces.
 *
 * Products that belong to no coleção are not dropped. They collect in a
 * final row, because a loose piece is still for sale and the row structure
 * would otherwise make it unreachable from here.
 */
export default async function ProductsPage() {
  const supabase = await createClient()
  const t = await getT()

  const [{ data: rawProducts }, { data: rawCollections }] = await Promise.all([
    supabase
      .from('products')
      .select('*, product_variants(*)')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('collections')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
      .order('name'),
  ])

  const products = ((rawProducts ?? []) as Product[]).map((p) => ({
    ...p,
    variants: p.variants ?? [],
  }))

  const byCollection = new Map<string, Product[]>()
  for (const p of products) {
    if (!p.collection_id) continue
    const list = byCollection.get(p.collection_id) ?? []
    list.push(p)
    byCollection.set(p.collection_id, list)
  }

  // An empty coleção has nothing to show beside its cover, so it is skipped
  // rather than rendered as a title above four gaps.
  const collections = ((rawCollections ?? []) as Collection[])
    .map((c) => ({ ...c, products: byCollection.get(c.id) ?? [] }))
    .filter((c) => (c.products?.length ?? 0) > 0)

  const loose = products.filter((p) => !p.collection_id)

  return (
    <div className="max-w-[1400px] mx-auto px-6 sm:px-8 pt-28 pb-28">
      {collections.map((collection, i) => (
        <section
          key={collection.id}
          className="rise mb-24 sm:mb-32"
          style={{ animationDelay: `${Math.min(i, 4) * 70}ms` }}
        >
          <h2 className="text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.05] tracking-[-0.03em] text-ink">
            {collection.name}
          </h2>

          {collection.description && (
            <p className="mt-5 text-[14px] text-ink-muted leading-[1.5] max-w-[34ch] whitespace-pre-line">
              {collection.description}
            </p>
          )}

          {/* One band: the cover leads, its pieces follow. Below lg it drops
              to two columns, where a five-across row would be unreadable. */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-5 gap-x-5 gap-y-10 items-start">
            {/* The link floats above the cover instead of sitting in the
                flow. In the flow it pushed the cover down by its own height,
                so the coleccao's picture started lower than the pieces beside
                it and the row never lined up. */}
            <div className="relative">
              <Link
                href={`/collections/${collection.slug}`}
                className="group absolute -top-7 left-0 text-[12px] text-ink-muted hover:text-ink transition-colors duration-150"
              >
                {t.shop.seeCollection}
                <span
                  aria-hidden
                  className="block h-px w-full bg-current origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none"
                />
              </Link>

              {/* Same ratio as a ProductCard's photograph, so the cover and
                  the pieces share a top and a bottom edge. */}
              <Link
                href={`/collections/${collection.slug}`}
                className="relative block aspect-[4/5] overflow-hidden bg-[#D9D9D9] group"
                aria-label={collection.name}
              >
                {collection.image && (
                  <Image
                    src={collection.image}
                    alt=""
                    fill
                    sizes="(max-width: 1024px) 50vw, 20vw"
                    className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                )}
                <span
                  aria-hidden
                  className="absolute inset-0 pointer-events-none outline outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]"
                />
              </Link>
            </div>

            {(collection.products ?? []).slice(0, PREVIEW).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ))}

      {loose.length > 0 && (
        <section className="rise">
          <h2 className="text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.05] tracking-[-0.03em] text-ink mb-10">
            {t.shop.looseTitle}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-10">
            {loose.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {collections.length === 0 && loose.length === 0 && (
        <p className="py-32 text-center text-[13px] text-ink-muted">{t.shop.noResults}</p>
      )}
    </div>
  )
}
