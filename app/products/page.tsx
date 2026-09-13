import { createClient } from '@/lib/supabase/server'
import { ProductGrid } from '@/components/products/ProductGrid'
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
    <div className="bg-[#F0E8D8] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 pt-12 pb-24">
        <ProductGrid
          products={products}
          collections={collections}
          tags={(tags as Tag[]) ?? []}
        />
      </div>
    </div>
  )
}
