import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ProductInteractive } from '@/components/products/ProductInteractive'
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

  // No container here: the split runs edge to edge, so the component owns its
  // own width and the page is only a data shell.
  return <ProductInteractive product={product} />
}
