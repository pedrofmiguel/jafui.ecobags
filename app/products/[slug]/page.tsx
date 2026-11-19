import { cache } from 'react'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { ProductInteractive } from '@/components/products/ProductInteractive'
import { ProductCard } from '@/components/products/ProductCard'
import { UnavailablePiece } from '@/components/products/UnavailablePiece'
import { getT } from '@/lib/i18n/server'
import type { Collection, Product, Tag } from '@/types'

export const revalidate = 60

interface PageProps {
  params: Promise<{ slug: string }>
}

/** How many related pieces sit under a product. */
const RELATED = 5

/** The live product for a slug, or null. Shared by the metadata and the page within one request. */
const getProduct = cache(async (slug: string) => {
  const supabase = await createClient()
  const { data } = await supabase
    .from('products')
    .select('*, product_tags(tag_id, tags(id, name, slug, type)), product_variants(*, category:product_categories(*)), category:product_categories(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()
  return data
})

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const [raw, t] = await Promise.all([getProduct(slug), getT()])
  // A sold piece's page stays out of search results.
  if (!raw) return { title: `${t.unavailable.title} — ${t.meta.brand}`, robots: { index: false } }
  return {
    title: `${raw.name} — ${t.meta.brand}`,
    description: raw.description ? String(raw.description).slice(0, 160) : undefined,
  }
}

/**
 * Pieces like one that is no longer for sale: its own type first, then its
 * coleção, then simply the newest pieces. Visitors cannot read a sold or
 * withdrawn product, so its type and coleção are read with the service key,
 * here on the server, and nothing else about it leaves this function.
 */
async function piecesLikeGone(slug: string): Promise<Product[]> {
  const supabase = await createClient()
  const live = () => supabase.from('products').select('*, product_variants(*)').eq('is_active', true)

  let gone: { id: string; category_id: string | null; collection_id: string | null } | null = null
  try {
    const { data } = await createServiceClient()
      .from('products')
      .select('id, category_id, collection_id')
      .eq('slug', slug)
      .maybeSingle()
    gone = data
  } catch {
    // No service key in this environment: the newest pieces will do.
  }

  if (gone?.category_id) {
    const { data } = await live().eq('category_id', gone.category_id).limit(RELATED)
    if (data?.length) return data as Product[]
  }
  if (gone?.collection_id) {
    const { data } = await live().eq('collection_id', gone.collection_id).limit(RELATED)
    if (data?.length) return data as Product[]
  }
  const { data } = await live().order('created_at', { ascending: false }).limit(RELATED)
  return (data ?? []) as Product[]
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params
  const raw = await getProduct(slug)

  // Sold, withdrawn or never there: say so, rather than sending the visitor
  // home with no word of why.
  if (!raw) return <UnavailablePiece pieces={await piecesLikeGone(slug)} />

  const supabase = await createClient()

  // Only for the link back up. Kept separate so a missing coleção can never
  // take the product page down with it.
  const { data: collection } = raw.collection_id
    ? await supabase
        .from('collections')
        .select('id, name, slug')
        .eq('id', raw.collection_id)
        .eq('is_active', true)
        .single()
    : { data: null }

  const product: Product = {
    ...raw,
    tags: (raw.product_tags as Array<{ tags: Tag }> | null)?.map((pt) => pt.tags).filter(Boolean) ?? [],
    variants: raw.product_variants ?? [],
    category: (Array.isArray(raw.category) ? raw.category[0] : raw.category) ?? null,
    collection: (collection as Collection) ?? null,
  }

  // Related pieces, from the strongest signal down: her coleção, then shared
  // tags, then the same product type, then the newest pieces. Every product
  // gets a row, loose ones included; before, a piece in no coleção and with
  // no tags had nothing under it but the link back to the Loja.
  const related = await relatedTo(product)

  // No container on the split: it runs edge to edge, so the component owns
  // its own width and the page is only a data shell.
  return (
    <>
      <ProductInteractive product={product} />

      {/* Matches the product block's own container, and keeps real air above
          it: flush against the photograph the row read as part of the piece
          rather than as other pieces. */}
      {related.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-24 sm:pt-32 pb-24 sm:pb-32">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-10">
            {related.map((p) => (
              <ProductCard key={p.id} product={{ ...p, variants: p.variants ?? [] }} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}

async function relatedTo(product: Product): Promise<Product[]> {
  const supabase = await createClient()
  const others = () =>
    supabase.from('products').select('*, product_variants(*)').eq('is_active', true).neq('id', product.id)

  if (product.collection_id) {
    const { data } = await others().eq('collection_id', product.collection_id).limit(RELATED)
    if (data?.length) return data as Product[]
  }

  const tagIds = (product.tags ?? []).map((t) => t.id)
  if (tagIds.length > 0) {
    // Two steps rather than an embedded filter: a PostgREST embed needs a
    // hint that fails silently if the constraint is ever renamed.
    const { data: tagged } = await supabase
      .from('product_tags')
      .select('product_id')
      .in('tag_id', tagIds)
      .neq('product_id', product.id)
      .limit(24)

    const ids = [...new Set((tagged ?? []).map((r) => r.product_id as string))].slice(0, RELATED)
    if (ids.length > 0) {
      const { data } = await others().in('id', ids).limit(RELATED)
      if (data?.length) return data as Product[]
    }
  }

  if (product.category_id) {
    const { data } = await others().eq('category_id', product.category_id).limit(RELATED)
    if (data?.length) return data as Product[]
  }

  const { data } = await others().order('created_at', { ascending: false }).limit(RELATED)
  return (data ?? []) as Product[]
}
