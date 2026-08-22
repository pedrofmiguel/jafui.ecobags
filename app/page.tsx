import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { ProductGrid } from '@/components/products/ProductGrid'
import { ListeningFigure } from '@/components/hero/ListeningFigure'
import { getT } from '@/lib/i18n/server'
import type { Product, Tag } from '@/types'

export const revalidate = 60


export default async function HomePage() {
  const supabase = await createClient()
  const t = await getT()

  const [{ data: rawProducts }, { data: tags }] = await Promise.all([
    supabase
      .from('products')
      .select('*, product_tags(tag_id, tags(id, name, slug)), product_variants(*)')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase.from('tags').select('*').order('name'),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const products: Product[] = (rawProducts ?? []).map((p: any) => ({
    ...p,
    tags: p.product_tags?.map((pt: { tags: unknown }) => pt.tags).filter(Boolean) ?? [],
    variants: p.product_variants ?? [],
  }))

  return (
    <>
      {/* ── Hero ────────────────────────────────────────── */}
      <section className="relative bg-[#000000] overflow-hidden flex flex-col items-center justify-center px-6 py-24 min-h-[88vh]">

        {/* Small metadata row */}
        <p
          className="text-[10px] tracking-[0.55em] uppercase text-[#D4C4A8]/50 mb-10 select-none"
          style={{ animation: 'fade-up 0.7s cubic-bezier(0.22,1,0.36,1) 0.05s both' }}
        >
          {t.home.eyebrow}
        </p>

        {/* Brand mark — logo */}
        <div
          style={{ animation: 'fade-up 0.85s cubic-bezier(0.22,1,0.36,1) 0.15s both' }}
        >
          <h1 className="sr-only">Já Fui</h1>
          <Image
            src="/web-app-manifest-512x512.png"
            alt="Já Fui"
            width={512}
            height={512}
            className="w-[clamp(280px,70vw,520px)] h-auto"
            priority
          />
        </div>

        {/* Description */}
        <p
          className="mt-12 text-sm tracking-[0.18em] text-[#D4C4A8]/60 text-center max-w-xs leading-relaxed select-none"
          style={{ animation: 'fade-up 0.7s cubic-bezier(0.22,1,0.36,1) 0.4s both' }}
        >
          {t.home.tagline}<br />{t.home.taglineSecond}
        </p>

        {/* Line-art figure, nodding along */}
        <div
          className="mt-14 text-[#D4C4A8]/70"
          style={{ animation: 'fade-up 0.7s cubic-bezier(0.22,1,0.36,1) 0.6s both' }}
        >
          <ListeningFigure className="w-[clamp(190px,42vw,300px)] h-auto" />
        </div>
      </section>


      {/* ── Product grid ────────────────────────────────── */}
      <div
        className="bg-[#F0E8D8]"
        style={{ animation: 'fade-up 0.6s cubic-bezier(0.22,1,0.36,1) 0.65s both' }}
      >
        <div className="max-w-6xl mx-auto px-4 pt-12 pb-24">
          <ProductGrid products={products} tags={(tags as Tag[]) ?? []} />
        </div>
      </div>
    </>
  )
}
