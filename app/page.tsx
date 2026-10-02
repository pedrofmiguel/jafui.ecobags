import { createClient } from '@/lib/supabase/server'
import { FeaturedGrid } from '@/components/products/FeaturedGrid'
import { HeroSlider } from '@/components/home/HeroSlider'
import { dictionaries } from '@/lib/i18n/dictionaries'
import { getLocale, getSiteCopy } from '@/lib/i18n/server'
import type { HeroSlide } from '@/lib/copy'
import type { Collection, Product } from '@/types'

export const revalidate = 60

/**
 * The hero is the designer's frame taken literally: photograph and type panel
 * butted together, edge to edge, filling the viewport. No container, no
 * margin, no ground colour behind them, because in the frame there is no seam
 * between the two - they are one surface split in an asymmetric ratio.
 *
 * The type panel reads PT in ink over EN in grey. That pairing is the brand
 * statement rather than a translation aid, which is why it renders both
 * dictionaries instead of following the visitor's chosen locale.
 */
export default async function HomePage() {
  const [supabase, locale, copy] = await Promise.all([
    createClient(),
    getLocale(),
    getSiteCopy(),
  ])

  // The front page shows coleções, not individual products: it is a way in
  // to the work rather than a catalogue, and the catalogue lives at /products.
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
        .select('id, collection_id, is_active')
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

  // Only when there is no coleção to show at all. A fresh install should not
  // land on an empty page, but a deliberate choice of no featured coleção
  // must not be overridden by filling the grid with recent products.
  const { data: rawFallback } = collections.length
    ? { data: null }
    : await supabase
        .from('products')
        .select('*, product_variants(*)')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(8)

  const fallbackProducts = ((rawFallback ?? []) as Product[]).map((p) => ({
    ...p,
    variants: p.variants ?? [],
  }))

  const pt = dictionaries.pt.home
  const en = dictionaries.en.home
  const slice = (copy?.[locale] ?? copy?.pt) ?? {}

  // Until she adds panels in the backoffice the hero still has something to
  // show: the brand line, on the default band, with no photograph. That is a
  // deliberate first slide rather than an empty page.
  const slides: HeroSlide[] =
    slice.hero && slice.hero.length > 0
      ? slice.hero
      : [
          {
            image: '/hero/melao.jpg',
            eyebrow: pt.eyebrow,
            body: `${pt.tagline} ${pt.taglineSecond}`,
            ctaLabel: en.newArrival,
            ctaHref: '/products',
          },
        ]

  return (
    <>
      <HeroSlider slides={slides} />

      {/* ── Coleções ──────────────────────────────────────────── */}
      <section className="max-w-[1400px] mx-auto px-6 sm:px-8 py-24 sm:py-32">
        <FeaturedGrid products={fallbackProducts} collections={collections} />
      </section>
    </>
  )
}
