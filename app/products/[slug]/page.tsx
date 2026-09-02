import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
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

  if (!raw) notFound()

  const product: Product = {
    ...raw,
    tags: (raw.product_tags as Array<{ tags: Tag }> | null)?.map((pt) => pt.tags).filter(Boolean) ?? [],
    variants: raw.product_variants ?? [],
    category: (Array.isArray(raw.category) ? raw.category[0] : raw.category) ?? null,
  }

  return (
    <div className="bg-[#F0E8D8] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-[10px] tracking-widest uppercase text-[#8C7D67] hover:text-[#0D0D0D] transition-colors mb-8"
        >
          <ChevronLeft size={12} />
          {t.product.backToShop}
        </Link>

        <ProductInteractive product={product} />
      </div>
    </div>
  )
}
