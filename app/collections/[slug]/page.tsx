import { cache } from 'react'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ZoomablePhoto } from '@/components/ui/Lightbox'
import { ChevronLeft } from 'lucide-react'
import { ProductCard } from '@/components/products/ProductCard'
import { getLocale, getT } from '@/lib/i18n/server'
import { collectionDescription } from '@/lib/products'
import type { Collection, Product } from '@/types'

export const revalidate = 60

interface PageProps {
  params: Promise<{ slug: string }>
}

/** The live coleção for a slug, or null. Shared by the metadata and the page within one request. */
const getCollection = cache(async (slug: string) => {
  const supabase = await createClient()
  const { data } = await supabase.from('collections').select('*').eq('slug', slug).eq('is_active', true).maybeSingle()
  return data as Collection | null
})

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const [collection, t, locale] = await Promise.all([getCollection(slug), getT(), getLocale()])
  if (!collection) return {}
  const description = collectionDescription(collection, locale)
  return {
    title: `${collection.name} | ${t.meta.brand}`,
    description: description ? description.slice(0, 160) : undefined,
  }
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
  const [t, locale] = await Promise.all([getT(), getLocale()])

  const collection = await getCollection(slug)
  if (!collection) notFound()
  const description = collectionDescription(collection, locale)

  const { data: rows } = await supabase
    .from('products')
    .select('*, product_tags(tag_id, tags(*)), product_variants(*)')
    .eq('collection_id', collection.id)
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const products: Product[] = (rows ?? []).map((p: any) => ({
    ...p,
    tags: p.product_tags?.map((pt: { tags: unknown }) => pt.tags).filter(Boolean) ?? [],
    variants: p.product_variants ?? [],
  }))

  // A coleção with nothing left in it is a dead end ("Hera · 0 produtos"),
  // so it answers like any page that is gone, with the way to the Loja.
  if (products.length === 0) notFound()

  return (
    <>
      <section className="grid grid-cols-1 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_460px] lg:min-h-[44dvh]">

        <div className="relative min-h-[30dvh] lg:min-h-0 bg-[#EFEFEF]">
          {/* Opens large, so the cover can be seen whole and uncropped. */}
          {collection.image && (
            <ZoomablePhoto
              src={collection.image}
              alt={collection.name}
              priority
              sizes="(max-width: 1024px) 100vw, 70vw"
              className="object-cover"
            />
          )}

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

            {description && (
              <p className="mt-5 text-[14px] text-ink-muted leading-[1.6] max-w-[40ch] whitespace-pre-line">
                {description}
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

      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 py-20 sm:py-24">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </>
  )
}
