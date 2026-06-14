import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { ProductGrid } from '@/components/products/ProductGrid'
import type { Product, Tag } from '@/types'

export const revalidate = 60

const MARQUEE_WORDS = [
  'ARTESANAL', 'FEITO À MÃO', 'UPCYCLING', 'PORTO',
  'ÚNICO', 'JÁ FUI', 'ECOBAGS', 'SEM DESPERDÍCIO',
]

export default async function HomePage() {
  const supabase = await createClient()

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
          Porto · Artesanal · Upcycling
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
          Malas feitas de tecidos com história.<br />Cada peça é única e irrepetível.
        </p>
      </section>

      {/* ── Marquee ticker ──────────────────────────────── */}
      <div
        className="bg-[#D4C4A8] border-y border-[#0D0D0D]/15 overflow-hidden py-3"
        style={{ animation: 'fade-up 0.6s cubic-bezier(0.22,1,0.36,1) 0.55s both' }}
      >
        <div
          className="flex whitespace-nowrap will-change-transform"
          style={{ animation: 'marquee 28s linear infinite' }}
        >
          {[0, 1].map((i) => (
            <span key={i} className="flex items-center">
              {MARQUEE_WORDS.map((word) => (
                <span key={word} className="inline-flex items-center">
                  <span className="text-[11px] tracking-[0.35em] uppercase font-black text-[#0D0D0D] px-5">
                    {word}
                  </span>
                  <span className="text-[#0D0D0D]/30 text-xs">·</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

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
