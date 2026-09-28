import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { FeaturedGrid } from '@/components/products/FeaturedGrid'
import { dictionaries } from '@/lib/i18n/dictionaries'
import type { Product } from '@/types'

export const revalidate = 60

/**
 * The hero is the designer's frame taken literally: photograph and type panel
 * butted together, edge to edge, filling the viewport. No container, no
 * margin, no ground colour behind them, because in the frame there is no seam
 * between the two - they are one surface split in an asymmetric ratio.
 *
 * The type panel reads PT in ink over EN in grey. That pairing is the brand
 * statement rather than a translation aid, which is why it renders both
 * dictionaries instead of following the visitor's chosen locale.
 */
export default async function HomePage() {
  const supabase = await createClient()

  const { data: rawFeatured } = await supabase
    .from('products')
    .select('*, product_variants(*)')
    .eq('is_active', true)
    .eq('is_featured', true)
    .order('created_at', { ascending: false })

  // The fallback exists so the front page is never blank on a fresh install.
  const { data: rawFallback } = (rawFeatured ?? []).length
    ? { data: null }
    : await supabase
        .from('products')
        .select('*, product_variants(*)')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(8)

  const featured = ((rawFeatured?.length ? rawFeatured : rawFallback ?? []) as Product[]).map(
    (p) => ({ ...p, variants: p.variants ?? [] })
  )

  const pt = dictionaries.pt.home
  const en = dictionaries.en.home

  return (
    <>
      {/* ── Hero ──────────────────────────────────────────────
          dvh rather than vh: on iOS the address bar would
          otherwise leave the panel clipped on first paint. */}
      <section className="grid grid-cols-1 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_440px] min-h-[100dvh]">

        <div className="relative min-h-[58dvh] lg:min-h-0">
          <Image
            src="/hero/melao.jpg"
            alt={pt.tagline}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 70vw"
            className="object-cover"
          />

          {/* Colourway, on the darker floor at the foot of the frame. */}
          <div className="absolute left-6 bottom-6 sm:left-8 sm:bottom-8 select-none">
            <p className="text-[15px] text-white leading-none mb-2.5">Melão</p>
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className="w-3.5 h-3.5 rounded-full ring-1 ring-white/30"
                style={{ backgroundColor: '#98AD79' }}
              />
              <span className="text-[12px] text-white/80 tabular-nums leading-none">04.</span>
            </div>
          </div>
        </div>

        {/* Type panel. pt-24 clears the fixed header without pushing the
            content into the middle of the column. */}
        <div className="flex flex-col justify-between gap-16 px-6 sm:px-8 pt-10 pb-8 lg:pt-24">
          <div className="rise">
            <p className="text-[13px] text-ink leading-snug">{pt.eyebrow}</p>
            <p className="text-[13px] text-ink-muted leading-snug">{en.eyebrow}</p>
          </div>

          <div className="rise" style={{ animationDelay: '100ms' }}>
            <p className="text-[13px] text-ink leading-[1.5] max-w-[38ch]">
              {pt.tagline} {pt.taglineSecond}
            </p>
            <p className="mt-4 text-[13px] text-ink-muted leading-[1.5] max-w-[38ch]">
              {en.tagline} {en.taglineSecond}
            </p>

            <div className="mt-10 pt-5 border-t border-rule/30">
              <p className="text-[13px] text-ink tracking-[0.02em]">BOLSA CAJU</p>
              <p className="text-[11px] text-ink-muted mt-0.5">{pt.newArrival}</p>
              <p className="text-[11px] text-ink-faint">{en.newArrival}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Catalogue ─────────────────────────────────────────── */}
      <section className="max-w-[1400px] mx-auto px-6 sm:px-8 py-24 sm:py-32">
        <FeaturedGrid products={featured} />
      </section>
    </>
  )
}
