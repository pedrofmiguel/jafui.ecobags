import { createClient } from '@/lib/supabase/server'
import { ProductCard } from '@/components/products/ProductCard'
import { CollectionRow } from '@/components/products/CollectionRow'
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
        <div
          key={collection.id}
          className="rise mb-24 sm:mb-32"
          style={{ animationDelay: `${Math.min(i, 4) * 70}ms` }}
        >
          <CollectionRow collection={collection} preview={PREVIEW} seeLabel={t.shop.seeCollection} />
        </div>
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
