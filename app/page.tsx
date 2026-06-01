import { createClient } from '@/lib/supabase/server'
import { ProductGrid } from '@/components/products/ProductGrid'
import type { Product, Tag } from '@/types'

export const revalidate = 60

export default async function HomePage() {
  const supabase = await createClient()

  const [{ data: rawProducts }, { data: tags }] = await Promise.all([
    supabase
      .from('products')
      .select('*, product_tags(tag_id, tags(id, name, slug)), product_variants(*)')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase.from('tags').select('*').order('name'),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const products: Product[] = (rawProducts ?? []).map((p: any) => ({
    ...p,
    tags: p.product_tags?.map((pt: { tags: unknown }) => pt.tags).filter(Boolean) ?? [],
    variants: p.product_variants ?? [],
  }))

  return (
    <div className="max-w-6xl mx-auto px-4 pt-10 pb-20">
      {/* Hero */}
      <div className="mb-12 text-center">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">
          Reutilizado. Único. Teu.
        </p>
        <h1 className="text-4xl md:text-6xl font-light tracking-[0.15em] uppercase text-ink">
          Ecobags
        </h1>
        <p className="mt-4 text-sm text-[#8C7D67] max-w-md mx-auto leading-relaxed">
          Cada artigo é artesanal, feito de tecidos recuperados — sofás, cortinas, tapeçarias.
          Não existem dois iguais.
        </p>
      </div>

      <ProductGrid products={products} tags={(tags as Tag[]) ?? []} />
    </div>
  )
}
