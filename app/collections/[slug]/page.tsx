import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronLeft } from 'lucide-react'
import { ProductCard } from '@/components/products/ProductCard'
import { getT } from '@/lib/i18n/server'
import type { Collection, Product } from '@/types'

export const revalidate = 60

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function CollectionPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()
  const t = await getT()

  const { data: raw } = await supabase
    .from('collections')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!raw) notFound()
  const collection = raw as Collection

  const { data: rows } = await supabase
    .from('products')
    .select('*, product_tags(tag_id, tags(id, name, slug, type)), product_variants(*)')
    .eq('collection_id', collection.id)
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const products: Product[] = (rows ?? []).map((p: any) => ({
    ...p,
    tags: p.product_tags?.map((pt: { tags: unknown }) => pt.tags).filter(Boolean) ?? [],
    variants: p.product_variants ?? [],
  }))

  return (
    <div className="bg-[#F0E8D8] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <Link
          href="/products"
          className="inline-flex items-center gap-1 text-[10px] tracking-widest uppercase text-[#5C4030] hover:text-[#0D0D0D] transition-colors mb-8"
        >
          <ChevronLeft size={12} />
          {t.product.backToShop}
        </Link>

        <div className="mb-12">
          {collection.image && (
            <div className="relative w-full aspect-[16/7] bg-[#D5C5B0] overflow-hidden mb-8">
              <Image
                src={collection.image}
                alt={collection.name}
                fill
                className="object-cover"
                priority
              />
            </div>
          )}

          <h1 className="text-2xl md:text-3xl font-light tracking-[0.1em] uppercase text-ink text-center text-balance">
            {collection.name}
          </h1>

          {collection.description && (
            <p className="mt-4 text-sm text-[#5C4030] leading-relaxed text-center max-w-xl mx-auto whitespace-pre-line">
              {collection.description}
            </p>
          )}
        </div>

        {products.length === 0 ? (
          <p className="py-20 text-center text-[#8C7D67] text-sm tracking-wide">
            {t.shop.noResults}
          </p>
        ) : (
          <>
            <p className="text-[11px] font-semibold tracking-widest uppercase text-[#5C4030] mb-4">
              {t.product.collectionProducts}
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
