import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CollectionRow } from '@/components/products/CollectionRow'
import { FeaturedGrid } from '@/components/products/FeaturedGrid'
import { HomeHero } from '@/components/home/HomeHero'
import { HomeStatement } from '@/components/home/HomeStatement'
import { ScrollReveal } from '@/components/home/ScrollReveal'
import { getSiteCopy, getT } from '@/lib/i18n/server'
import { homePhotos } from '@/lib/home-photos'
import { withVariants } from '@/lib/products'
import type { Collection, Product } from '@/types'

export const revalidate = 60

/**
 * The front page, on one sand surface from top to bottom: the hero
 * (headline, the two lines from the old green opening, the atelier collage),
 * the statement ("Já fui cortina, sofá e lençol. Agora sou tua.") fading in
 * as it arrives, then the coleções chosen in the backoffice, one row each.
 * It scrolls natively, like every other page: the eased Lenis scrolling it
 * used to run on made the wheel feel delayed here and nowhere else.
 */
export default async function HomePage() {
  const [supabase, t, copy] = await Promise.all([createClient(), getT(), getSiteCopy()])
  // The hero's and the sentence's photographs, chosen in Textos.
  const photos = homePhotos(copy)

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
    list.push(withVariants(cp))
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

  const fallbackProducts = ((rawFallback ?? []) as Product[]).map(withVariants)

  return (
    <div data-page-ground="sand" className="bg-jf-sand text-jf-ink">
        <HomeHero
          title={t.home.hero.title}
          sub={[t.home.tagline, t.home.taglineSecond]}
          cta={t.home.hero.cta}
          scrollLabel={t.home.hero.scroll}
          photos={photos.hero}
        />
        <HomeStatement text={t.home.statement} cta={t.home.hero.cta} photos={photos.slots} />

        {/* ── Coleções ──────────────────────────────────────────
            The ones featured in the backoffice, one row each: the cover,
            then three of its pieces. Each fades up as it scrolls into view. */}
        <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-16 sm:pt-24 pb-24 sm:pb-32">
          {collections.map((collection) => (
            <ScrollReveal key={collection.id} className="mb-16 sm:mb-24">
              <CollectionRow
                collection={collection}
                preview={3}
                seeLabel={t.shop.seeCollection}
                headingClassName="text-[clamp(1.6rem,2.8vw,2.25rem)]"
                surface="sand"
              />
            </ScrollReveal>
          ))}

          {/* Only reached when nothing is featured at all. */}
          {collections.length === 0 && (
            <FeaturedGrid products={fallbackProducts} collections={[]} surface="sand" />
          )}

          {collections.length > 0 && (
            <div className="flex justify-center">
              <Link
                href="/products"
                className="jf-dashed inline-block px-10 py-3.5 text-[12px] tracking-[0.18em] uppercase text-jf-ink transition-[background-color,color,scale] duration-150 hover:bg-jf-ink hover:text-jf-sand active:scale-[0.96]"
              >
                {t.shop.allProducts}
              </Link>
            </div>
          )}
        </div>
    </div>
  )
}
