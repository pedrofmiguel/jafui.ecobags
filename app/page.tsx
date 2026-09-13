import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { FeaturedGrid } from '@/components/products/FeaturedGrid'
import { getT } from '@/lib/i18n/server'
import type { Product } from '@/types'

export const revalidate = 60

export default async function HomePage() {
  const supabase = await createClient()
  const t = await getT()

  const { data: rawFeatured } = await supabase
    .from('products')
    .select('*, product_variants(*)')
    .is('parent_id', null)
    .eq('is_active', true)
    .eq('is_featured', true)
    .order('created_at', { ascending: false })

  // Falls back to the most recent entries when nothing is ticked, so the
  // front page is never blank on a fresh install or after a clear-out.
  const { data: rawFallback } = (rawFeatured ?? []).length
    ? { data: null }
    : await supabase
        .from('products')
        .select('*, product_variants(*)')
        .is('parent_id', null)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(8)

  const top = (rawFeatured?.length ? rawFeatured : rawFallback ?? []) as Product[]

  // Fetched separately and stitched: a self-referencing embed needs a
  // PostgREST hint that fails silently if the constraint is renamed.
  const { data: rawChildren } = await supabase
    .from('products')
    .select('id, parent_id, price, is_active')
    .in('parent_id', top.map((p) => p.id).length ? top.map((p) => p.id) : ['00000000-0000-0000-0000-000000000000'])
    .eq('is_active', true)

  const childrenOf = new Map<string, Product[]>()
  for (const c of (rawChildren ?? []) as Product[]) {
    if (!c.parent_id) continue
    const list = childrenOf.get(c.parent_id) ?? []
    list.push(c)
    childrenOf.set(c.parent_id, list)
  }

  const featured: Product[] = top
    .map((p) => ({
      ...p,
      variants: p.variants ?? [],
      children: childrenOf.get(p.id) ?? [],
    }))
    // An empty categoria has nothing to show and would render "desde EUR 0.00".
    .filter((p) => !(p.is_category === true && (p.children?.length ?? 0) === 0))

  return (
    <>
      {/* ── Hero ────────────────────────────────────────── */}
      <section className="relative bg-[#000000] overflow-hidden flex flex-col items-center justify-center px-6 py-24 min-h-[88vh]">

        {/* Small metadata row */}
        <p
          // text-center is not optional here: this string is editable from the
          // backoffice, so it has to wrap gracefully at any length. The tighter
          // tracking below sm keeps the default copy on one line at 360px.
          className="text-[10px] tracking-[0.3em] sm:tracking-[0.55em] uppercase text-[#D4C4A8]/50 mb-10 select-none text-center"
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


      {/* ── Featured ────────────────────────────────────── */}
      <div
        className="bg-[#F0E8D8]"
        style={{ animation: 'fade-up 0.6s cubic-bezier(0.22,1,0.36,1) 0.65s both' }}
      >
        <div className="max-w-6xl mx-auto px-4 pt-12 pb-24">
          <FeaturedGrid products={featured} />
        </div>
      </div>
    </>
  )
}
