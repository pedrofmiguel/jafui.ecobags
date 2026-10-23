import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ProductInteractive } from '@/components/products/ProductInteractive'
import { ProductCard } from '@/components/products/ProductCard'
import type { Collection, Product, Tag } from '@/types'

export const revalidate = 60

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: raw } = await supabase
    .from('products')
    .select('*, product_tags(tag_id, tags(id, name, slug, type)), product_variants(*, category:product_categories(*)), category:product_categories(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  // redirect rather than notFound: this streams, and a notFound here would
  // return a 404 status and only bounce home from the client. A deleted or
  // deactivated product should be a real server redirect.
  if (!raw) redirect('/')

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

  // Related pieces. Her coleccao is the strongest signal she gives us, so it
  // leads; tags are the fallback for a loose product that belongs to none.
  // Both exclude this product, and the row is simply omitted when neither
  // turns anything up rather than padded with unrelated stock.
  const tagIds = (product.tags ?? []).map((t) => t.id)

  const { data: byCollection } = product.collection_id
    ? await supabase
        .from('products')
        .select('*, product_variants(*)')
        .eq('collection_id', product.collection_id)
        .eq('is_active', true)
        .neq('id', product.id)
        .limit(5)
    : { data: null }

  let related = (byCollection ?? []) as Product[]

  if (related.length === 0 && tagIds.length > 0) {
    // Two steps rather than an embedded filter: a PostgREST embed needs a
    // hint that fails silently if the constraint is ever renamed.
    const { data: tagged } = await supabase
      .from('product_tags')
      .select('product_id')
      .in('tag_id', tagIds)
      .neq('product_id', product.id)
      .limit(24)

    const ids = [...new Set((tagged ?? []).map((r) => r.product_id as string))].slice(0, 5)
    if (ids.length > 0) {
      const { data: rows } = await supabase
        .from('products')
        .select('*, product_variants(*)')
        .in('id', ids)
        .eq('is_active', true)
        .limit(5)
      related = (rows ?? []) as Product[]
    }
  }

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
