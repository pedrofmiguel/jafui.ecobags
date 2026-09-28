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

/**
 * Built on the front page's split: photograph on one side, a narrow column of
 * type on the other, no container and no margin between them.
 *
 * It stops short of a full 100dvh, unlike the front page. There the split is
 * the whole arrival and nothing below it is urgent; here the products are
 * what the visitor came for, so the panel is sized to leave the top of the
 * grid showing rather than hiding it under a fold.
 */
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
    <>
      <section className="grid grid-cols-1 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_460px] lg:min-h-[58dvh]">

        <div className="relative min-h-[38dvh] lg:min-h-0 bg-[#EFEFEF]">
          {collection.image && (
            <Image
              src={collection.image}
              alt={collection.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 70vw"
              className="object-cover"
            />
          )}

          {/* Light falloff so the transparent header's links stay legible
              over whatever the top of this photograph happens to be. */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-white/70 via-white/25 to-transparent pointer-events-none"
          />
        </div>

        <div className="flex flex-col justify-between gap-8 px-6 sm:px-8 pt-10 pb-10 lg:pt-24">
          <div className="rise">
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-[12px] text-ink-muted hover:text-ink transition-colors duration-150"
            >
              <ChevronLeft size={14} strokeWidth={1.5} aria-hidden />
              {t.product.backToShop}
            </Link>
          </div>

          <div className="rise" style={{ animationDelay: '100ms' }}>
            <h1 className="text-[30px] sm:text-[38px] leading-[1.05] tracking-[-0.02em] text-ink text-balance">
              {collection.name}
            </h1>

            {collection.description && (
              <p className="mt-5 text-[14px] text-ink-muted leading-[1.6] max-w-[40ch] whitespace-pre-line">
                {collection.description}
              </p>
            )}

            <div className="mt-8 pt-5 border-t border-rule/30">
              <p className="text-[11px] text-ink-faint tabular-nums">
                {products.length}{' '}
                {products.length === 1 ? t.shop.oneProduct : t.shop.manyProducts}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1400px] mx-auto px-6 sm:px-8 py-20 sm:py-24">
        {products.length === 0 ? (
          <p className="py-24 text-center text-[13px] text-ink-muted">{t.shop.noResults}</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
