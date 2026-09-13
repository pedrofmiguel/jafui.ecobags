import { createClient } from '@/lib/supabase/server'
import { ProductGrid } from '@/components/products/ProductGrid'
import type { Product, Tag } from '@/types'

export const revalidate = 60

export default async function ProductsPage() {
  const supabase = await createClient()

  const [{ data: rawProducts }, { data: tags }] = await Promise.all([
    supabase
      .from('products')
      .select('*, product_tags(tag_id, tags(id, name, slug, type)), product_variants(*)')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase.from('tags').select('*').order('name'),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const all: Product[] = (rawProducts ?? []).map((p: any) => ({
    ...p,
    tags: p.product_tags?.map((pt: { tags: unknown }) => pt.tags).filter(Boolean) ?? [],
    variants: p.product_variants ?? [],
  }))

  // One pass over the full set: a categoria is any entry something points at.
  const childrenOf = new Map<string, Product[]>()
  for (const p of all) {
    if (!p.parent_id) continue
    const list = childrenOf.get(p.parent_id) ?? []
    list.push(p)
    childrenOf.set(p.parent_id, list)
  }

  // The flag, or the child count for rows written before it existed.
  const isCat = (p: Product) => p.is_category === true || childrenOf.has(p.id)

  // An empty categoria is hidden from the shop. There is nothing to browse
  // into, and that is the state every categoria is in the moment it is made.
  const categories = all
    .filter((p) => isCat(p) && (childrenOf.get(p.id)?.length ?? 0) > 0)
    .map((p) => ({ ...p, children: childrenOf.get(p.id) ?? [] }))

  // Everything that is not itself a categoria, flattened: loose products and
  // the products filed inside categorias, side by side.
  const products = all.filter((p) => !isCat(p))

  return (
    <div className="bg-[#F0E8D8] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 pt-12 pb-24">
        <ProductGrid products={products} categories={categories} tags={(tags as Tag[]) ?? []} />
      </div>
    </div>
  )
}
