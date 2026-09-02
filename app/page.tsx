import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { ProductGrid } from '@/components/products/ProductGrid'
import { getT } from '@/lib/i18n/server'
import type { Product, Tag } from '@/types'

export const revalidate = 60


export default async function HomePage() {
  const supabase = await createClient()
  const t = await getT()

  const [{ data: rawProducts }, { data: tags }, { data: rawChildren }] = await Promise.all([
    // Only top-level entries appear in the grid. A categoria stands in for
    // everything filed under it.
    supabase
      .from('products')
      .select('*, product_tags(tag_id, tags(id, name, slug, type)), product_variants(*)')
      .is('parent_id', null)
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase.from('tags').select('*').order('name'),
    // Fetched separately and stitched below rather than embedded: a
    // self-referencing embed needs a PostgREST hint that breaks quietly if
    // the constraint is ever renamed.
    supabase
      .from('products')
      .select('id, parent_id, name, slug, price, images, description, is_active, is_surprise, created_at')
      .not('parent_id', 'is', null)
      .eq('is_active', true),
  ])

  const childrenOf = new Map<string, Product[]>()
  for (const c of (rawChildren ?? []) as Product[]) {
    if (!c.parent_id) continue
    const list = childrenOf.get(c.parent_id) ?? []
    list.push(c)
    childrenOf.set(c.parent_id, list)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const products: Product[] = (rawProducts ?? []).map((p: any) => ({
    ...p,
    tags: p.product_tags?.map((pt: { tags: unknown }) => pt.tags).filter(Boolean) ?? [],
    variants: p.product_variants ?? [],
    children: childrenOf.get(p.id) ?? [],
  }))

  return (
    <>
      {/* ── Hero ────────────────────────────────────────── */}
      <section className="relative bg-[#000000] overflow-hidden flex flex-col items-center justify-center px-6 py-24 min-h-[88vh]">

        {/* Small metadata row */}
        <p
          className="text-[10px] tracking-[0.55em] uppercase text-[#D4C4A8]/50 mb-10 select-none"
          style={{ animation: 'fade-up 0.7s cubic-bezier(0.22,1,0.36,1) 0.05s both' }}
        >
          {t.home.eyebrow}
        </p>

        {/* Brand mark — logo */}
        <div
          style={{ animation: 'fade-up 0.85s cubic-bezier(0.22,1,0.36,1) 0.15s both' }}
        >
          <h1 className="sr-only">Já Fui</h1>
          <Image
            src="/web-app-manifest-512x512.png"
            alt="Já Fui"
            width={512}
            height={512}
            className="w-[clamp(280px,70vw,520px)] h-auto"
            priority
          />
        </div>

        {/* Description */}
        <p
          className="mt-12 text-sm tracking-[0.18em] text-[#D4C4A8]/60 text-center max-w-md text-balance leading-relaxed whitespace-pre-line select-none"
          style={{ animation: 'fade-up 0.7s cubic-bezier(0.22,1,0.36,1) 0.4s both' }}
        >
          {t.home.tagline}<br />{t.home.taglineSecond}
        </p>
      </section>


      {/* ── Product grid ────────────────────────────────── */}
      <div
        className="bg-[#F0E8D8]"
        style={{ animation: 'fade-up 0.6s cubic-bezier(0.22,1,0.36,1) 0.65s both' }}
      >
        <div className="max-w-6xl mx-auto px-4 pt-12 pb-24">
          <ProductGrid products={products} tags={(tags as Tag[]) ?? []} />
        </div>
      </div>
    </>
  )
}
