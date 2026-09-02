import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ProductInteractive } from '@/components/products/ProductInteractive'
import { getT } from '@/lib/i18n/server'
import type { Product, Tag } from '@/types'
import { ChevronLeft } from 'lucide-react'

export const revalidate = 60

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()
  const t = await getT()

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

  // Fetched separately from the product itself: a self-referencing embed
  // needs a PostgREST hint that breaks quietly if the constraint is renamed.
  const [{ data: children }, { data: parent }] = await Promise.all([
    supabase
      .from('products')
      .select('*')
      .eq('parent_id', raw.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    raw.parent_id
      ? supabase.from('products').select('id, name, slug').eq('id', raw.parent_id).single()
      : Promise.resolve({ data: null }),
  ])

  const product: Product = {
    ...raw,
    tags: (raw.product_tags as Array<{ tags: Tag }> | null)?.map((pt) => pt.tags).filter(Boolean) ?? [],
    variants: raw.product_variants ?? [],
    category: (Array.isArray(raw.category) ? raw.category[0] : raw.category) ?? null,
    children: (children ?? []) as Product[],
    parent: (parent as Product) ?? null,
  }

  return (
    <div className="bg-[#F0E8D8] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <Link
          href={product.parent ? `/products/${product.parent.slug}` : '/products'}
          className="inline-flex items-center gap-1 text-[10px] tracking-widest uppercase text-[#5C4030] hover:text-[#0D0D0D] transition-colors mb-8"
        >
          <ChevronLeft size={12} />
          {product.parent ? product.parent.name : t.product.backToShop}
        </Link>

        <ProductInteractive product={product} />
      </div>
    </div>
  )
}
