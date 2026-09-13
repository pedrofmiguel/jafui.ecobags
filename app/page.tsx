import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { FeaturedGrid } from '@/components/products/FeaturedGrid'
import { getT } from '@/lib/i18n/server'
import type { Collection, Product } from '@/types'

export const revalidate = 60

export default async function HomePage() {
  const supabase = await createClient()
  const t = await getT()

  // Coleções first, because whether we fall back to recent products depends
  // on whether anything at all is featured - including them.
  const { data: rawCollections } = await supabase
    .from('collections')
    .select('*')
    .eq('is_active', true)
    .eq('is_featured', true)
    .order('sort_order')
    .order('name')

  // Stitched rather than embedded: a PostgREST embed needs a hint that fails
  // silently if the constraint is ever renamed.
  const collectionIds = (rawCollections ?? []).map((c) => c.id)
  const { data: colProducts } = collectionIds.length
    ? await supabase
        .from('products')
        .select('id, collection_id, price, is_active')
        .in('collection_id', collectionIds)
        .eq('is_active', true)
    : { data: [] }

  const byCollection = new Map<string, Product[]>()
  for (const cp of (colProducts ?? []) as Product[]) {
    if (!cp.collection_id) continue
    const list = byCollection.get(cp.collection_id) ?? []
    list.push(cp)
    byCollection.set(cp.collection_id, list)
  }

  // An empty coleção has nothing to browse into.
  const collections: Collection[] = ((rawCollections ?? []) as Collection[])
    .map((c) => ({ ...c, products: byCollection.get(c.id) ?? [] }))
    .filter((c) => (c.products?.length ?? 0) > 0)

  const { data: rawFeatured } = await supabase
    .from('products')
    .select('*, product_variants(*)')
    .eq('is_active', true)
    .eq('is_featured', true)
    .order('created_at', { ascending: false })

  // The fallback exists so the front page is never blank on a fresh install.
  // It must only fire when NOTHING is featured: if she has picked coleções and
  // deliberately picked no products, filling the page with recent products is
  // the opposite of what she asked for.
  const nothingFeatured = collections.length === 0 && (rawFeatured ?? []).length === 0
  const { data: rawFallback } = nothingFeatured
    ? await supabase
        .from('products')
        .select('*, product_variants(*)')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(8)
    : { data: null }

  const featured = ((rawFeatured?.length ? rawFeatured : rawFallback ?? []) as Product[]).map(
    (p) => ({ ...p, variants: p.variants ?? [] })
  )

  return (
    <>
      {/* ── Hero ────────────────────────────────────────── */}
      <section className="relative bg-[#000000] overflow-hidden flex flex-col items-center justify-center px-6 py-12 sm:py-16 min-h-[68svh]">

        {/* Small metadata row */}
        <p
          // text-center is not optional here: this string is editable from the
          // backoffice, so it has to wrap gracefully at any length. The tighter
          // tracking below sm keeps the default copy on one line at 360px.
          className="text-[10px] tracking-[0.3em] sm:tracking-[0.55em] uppercase text-[#D4C4A8]/50 mb-6 sm:mb-8 select-none text-center"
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
            className="w-[clamp(190px,44vw,340px)] h-auto"
            priority
          />
        </div>

        {/* Description */}
        <p
          className="mt-8 sm:mt-10 text-sm tracking-[0.18em] text-[#D4C4A8]/60 text-center max-w-md text-balance leading-relaxed whitespace-pre-line select-none"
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
        <div className="max-w-6xl mx-auto px-4 pt-10 pb-24">
          <FeaturedGrid products={featured} collections={collections} />
        </div>
      </div>
    </>
  )
}
