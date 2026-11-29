import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { ProductInteractive } from '@/components/products/ProductInteractive'
import { ProductCard } from '@/components/products/ProductCard'
import { UnavailablePiece } from '@/components/products/UnavailablePiece'
import { getLocale, getT } from '@/lib/i18n/server'
import { isSoldOut, productDescription, productName, withVariants } from '@/lib/products'
import type { Collection, Product, ProductVariant, Tag } from '@/types'

export const revalidate = 60

interface PageProps {
  params: Promise<{ slug: string }>
  /** `v`: the variant to open on, from a colour dot on a product card. */
  searchParams: Promise<{ v?: string | string[] }>
}

/** How many related pieces sit under a product. */
const RELATED = 5

/** The live product for a slug, or null. Shared by the metadata and the page within one request. */
const getProduct = cache(async (slug: string) => {
  const supabase = await createClient()
  const { data } = await supabase
    .from('products')
    .select('*, product_tags(tag_id, tags(*)), product_variants(*, category:product_categories(*)), category:product_categories(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()
  return data
})

/** A piece visitors can no longer read: what is needed to say why, and to show others like it. */
interface GonePiece {
  category_id: string | null
  collection_id: string | null
  soldOut: boolean
}

/**
 * A product switched off the shop, read with the service key since
 * visitors cannot read it: whether a piece ever had this address, and
 * whether it sold out. Only its type and coleção leave this function. Null
 * when there is none (or no service key to ask with).
 */
const getGone = cache(async (slug: string): Promise<GonePiece | null> => {
  try {
    const { data } = await createServiceClient()
      .from('products')
      .select('category_id, collection_id, stock, product_variants(stock, is_active)')
      .eq('slug', slug)
      .maybeSingle()
    if (!data) return null
    const variants = (data.product_variants ?? []) as Pick<ProductVariant, 'stock' | 'is_active'>[]
    return {
      category_id: data.category_id,
      collection_id: data.collection_id,
      soldOut: isSoldOut({ stock: data.stock, variants: variants as ProductVariant[] }),
    }
  } catch {
    return null
  }
})

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const [raw, t, locale] = await Promise.all([getProduct(slug), getT(), getLocale()])
  // Neither a sold piece's page nor a missing one belongs in search results.
  if (!raw) {
    const gone = await getGone(slug)
    const title = gone?.soldOut ? t.unavailable.title : t.notFound.title
    return { title: `${title} | ${t.meta.brand}`, robots: { index: false } }
  }
  const description = productDescription(raw, locale)
  return {
    title: `${productName(raw, locale)} | ${t.meta.brand}`,
    description: description ? description.slice(0, 160) : undefined,
  }
}

/** Pieces like one that sold: its own type first, then its coleção, then simply the newest pieces. */
async function piecesLikeGone(gone: GonePiece): Promise<Product[]> {
  const supabase = await createClient()
  const live = () => supabase.from('products').select('*, product_variants(*)').eq('is_active', true)

  if (gone.category_id) {
    const { data } = await live().eq('category_id', gone.category_id).limit(RELATED)
    if (data?.length) return data as Product[]
  }
  if (gone.collection_id) {
    const { data } = await live().eq('collection_id', gone.collection_id).limit(RELATED)
    if (data?.length) return data as Product[]
  }
  const { data } = await live().order('created_at', { ascending: false }).limit(RELATED)
  return (data ?? []) as Product[]
}

export default async function ProductPage({ params, searchParams }: PageProps) {
  const [{ slug }, { v }] = await Promise.all([params, searchParams])
  const raw = await getProduct(slug)

  // Not on the shop. A piece that sold out says so, with others like it.
  // Anything else (an address that never was a piece, or one she took off
  // the shop with stock left) is a page that does not exist: the site's
  // own, with a real 404, rather than "this piece was sold".
  if (!raw) {
    const gone = await getGone(slug)
    if (!gone?.soldOut) notFound()
    return <UnavailablePiece pieces={await piecesLikeGone(gone)} />
  }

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

  // Related pieces: her coleção mixed with others from across the Loja.
  // Every product gets a row, loose ones included.
  const [related, t] = await Promise.all([relatedTo(product), getT()])

  // No container on the split: it runs edge to edge, so the component owns
  // its own width and the page is only a data shell.
  return (
    <>
      {/* Keyed by the variant asked for, so following a colour dot to the piece
          already on screen opens on that one too. */}
      <ProductInteractive
        key={`${product.id}:${typeof v === 'string' ? v : ''}`}
        product={product}
        openOn={typeof v === 'string' ? v : undefined}
      />

      {/* Matches the product block's own container, and keeps real air above
          it: flush against the photograph the row read as part of the piece
          rather than as other pieces. Titled, so the row says what it is
          (set like the sold piece page's "Peças semelhantes"). */}
      {related.length > 0 && (
        <section
          aria-labelledby="related-title"
          className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-24 sm:pt-32 pb-24 sm:pb-32"
        >
          <h2 id="related-title" className="text-[22px] sm:text-[26px] tracking-[-0.02em] text-ink mb-8">
            {t.product.related}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-10">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}

/** A fresh order every call (Fisher–Yates). */
function shuffled<T>(items: T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * The pieces under a product: some from her coleção, the rest picked at
 * random from the rest of the Loja, alternated so the row reads as both.
 * Up to half the row comes from the coleção; whichever side runs short is
 * topped up from the other. Pieces still for sale come first on each side,
 * so a sold-out one only shows when there is nothing else to fill the row.
 *
 * The pick changes whenever the page is rebuilt, at most once a minute
 * (see `revalidate`), so returning visitors see other pieces.
 */
async function relatedTo(product: Product): Promise<Product[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('products')
    .select('*, product_variants(*)')
    .eq('is_active', true)
    .neq('id', product.id)
    .order('created_at', { ascending: false })
    .limit(200)

  const pool = shuffled(((data ?? []) as Product[]).map(withVariants))
  const forSaleFirst = (list: Product[]) => [
    ...list.filter((p) => !isSoldOut(p)),
    ...list.filter((p) => isSoldOut(p)),
  ]
  const inCollection = (p: Product) => !!product.collection_id && p.collection_id === product.collection_id
  const sameCollection = forSaleFirst(pool.filter(inCollection))
  const elsewhere = forSaleFirst(pool.filter((p) => !inCollection(p)))

  let fromCollection = Math.min(Math.ceil(RELATED / 2), sameCollection.length)
  const fromElsewhere = Math.min(RELATED - fromCollection, elsewhere.length)
  fromCollection = Math.min(RELATED - fromElsewhere, sameCollection.length)

  const row: Product[] = []
  for (let i = 0; i < Math.max(fromCollection, fromElsewhere); i++) {
    if (i < fromCollection) row.push(sameCollection[i])
    if (i < fromElsewhere) row.push(elsewhere[i])
  }
  return row
}
