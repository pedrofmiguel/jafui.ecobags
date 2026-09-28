import { createClient } from '@/lib/supabase/server'
import { ProductGrid } from '@/components/products/ProductGrid'
import { dictionaries } from '@/lib/i18n/dictionaries'
import type { Collection, Product, Tag } from '@/types'

export const revalidate = 60

export default async function ProductsPage() {
  const supabase = await createClient()

  const [{ data: rawProducts }, { data: tags }, { data: rawCollections }] = await Promise.all([
    supabase
      .from('products')
      .select('*, product_tags(tag_id, tags(id, name, slug, type)), product_variants(*)')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase.from('tags').select('*').order('name'),
    supabase
      .from('collections')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
      .order('name'),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const products: Product[] = (rawProducts ?? []).map((p: any) => ({
    ...p,
    tags: p.product_tags?.map((pt: { tags: unknown }) => pt.tags).filter(Boolean) ?? [],
    variants: p.product_variants ?? [],
  }))

  const byCollection = new Map<string, Product[]>()
  for (const p of products) {
    if (!p.collection_id) continue
    const list = byCollection.get(p.collection_id) ?? []
    list.push(p)
    byCollection.set(p.collection_id, list)
  }

  // An empty coleção is hidden: there is nothing to browse into, and that is
  // the state every coleção is in the moment it is created.
  const collections: Collection[] = ((rawCollections ?? []) as Collection[])
    .map((c) => ({ ...c, products: byCollection.get(c.id) ?? [] }))
    .filter((c) => (c.products?.length ?? 0) > 0)

  return (
    // pt-32 clears the fixed header, which carries no surface of its own and
    // so cannot push content down the way a solid bar would.
    <div className="max-w-[1400px] mx-auto px-6 sm:px-8 pt-32 pb-28">
      <header className="rise flex items-baseline justify-between gap-6 mb-12">
        <div>
          <h1 className="text-[28px] sm:text-[34px] leading-none tracking-[-0.02em] text-ink">
            {dictionaries.pt.nav.shop}
          </h1>
          <p className="text-[13px] text-ink-muted mt-1.5">{dictionaries.en.nav.shop}</p>
        </div>
        <p className="text-[11px] text-ink-faint tabular-nums flex-shrink-0">
          {String(products.length).padStart(2, '0')}
        </p>
      </header>

      <div className="rise" style={{ animationDelay: '100ms' }}>
        <ProductGrid
          products={products}
          collections={collections}
          tags={(tags as Tag[]) ?? []}
        />
      </div>
    </div>
  )
}
