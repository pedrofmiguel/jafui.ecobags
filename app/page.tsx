import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { FeaturedGrid } from '@/components/products/FeaturedGrid'
import { CollectionRow } from '@/components/products/CollectionRow'
import { HeroSlider } from '@/components/home/HeroSlider'
import { dictionaries } from '@/lib/i18n/dictionaries'
import { getLocale, getSiteCopy, getT } from '@/lib/i18n/server'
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
  const [supabase, locale, copy, t] = await Promise.all([
    createClient(),
    getLocale(),
    getSiteCopy(),
    getT(),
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
        .select('*, product_variants(*)')
        .in('collection_id', collectionIds)
        .eq('is_active', true)
    : { data: [] }

  const byCollection = new Map<string, Product[]>()
  for (const cp of (colProducts ?? []) as Product[]) {
    if (!cp.collection_id) continue
    const list = byCollection.get(cp.collection_id) ?? []
    list.push({ ...cp, variants: cp.variants ?? [] })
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
  // show: the brand line on the default band, with an empty well where the
  // photograph goes. Deliberately no stock shot - the same grey the rest of
  // the site uses for a picture that is not there yet, so it reads as
  // unfilled rather than as a choice someone made.
  const slides: HeroSlide[] =
    slice.hero && slice.hero.length > 0
      ? slice.hero
      : [
          {
            eyebrow: pt.eyebrow,
            body: `${pt.tagline} ${pt.taglineSecond}`,
            ctaLabel: en.newArrival,
            ctaHref: '/products',
          },
        ]

  return (
    <>
      <HeroSlider slides={slides} />

      {/* ── Coleções ────────────────────────────────────────────
          One row each: the cover, then two of its pieces. The Loja
          runs the same row four pieces wide. */}
      <div className="max-w-[1400px] mx-auto px-6 sm:px-8 pt-24 sm:pt-32 pb-24 sm:pb-32">
        {collections.map((collection, i) => (
          <div
            key={collection.id}
            className="rise mb-24 sm:mb-32"
            style={{ animationDelay: `${Math.min(i, 4) * 70}ms` }}
          >
            <CollectionRow
              collection={collection}
              preview={2}
              seeLabel={t.shop.seeCollection}
              headingClassName="text-[clamp(1.6rem,2.8vw,2.25rem)]"
            />
          </div>
        ))}

        {/* Only reached when nothing is featured at all. */}
        {collections.length === 0 && (
          <FeaturedGrid products={fallbackProducts} collections={[]} />
        )}

        {collections.length > 0 && (
          <div className="flex justify-center">
            <Link
              href="/products"
              className="inline-block border border-dashed border-ink text-ink text-[12px] tracking-[0.18em] uppercase px-10 py-3.5 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
            >
              {t.shop.allProducts}
            </Link>
          </div>
        )}
      </div>
    </>
  )
}
