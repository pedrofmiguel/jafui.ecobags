import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { resolveHowItWorks, normaliseCopy, type LegacyHowItWorks } from '@/lib/copy'
import { getLocale, getT } from '@/lib/i18n/server'
import { accent } from '@/lib/accents'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.howItWorksTitle, description: t.meta.howItWorksDescription }
}

/**
 * The steps borrow the frames' numeral treatment: the figure set large and
 * light in its own column, with a period after it, carrying the sequence so
 * no "Passo 1" label has to.
 *
 * Copy follows the visitor's chosen language rather than pairing PT with EN.
 * The bilingual stacking is a brand device for the showcase frames; on a page
 * someone is reading to understand a process it would only double the length.
 */
export default async function ComoFuncionaPage() {
  const [supabase, locale] = await Promise.all([createClient(), getLocale()])
  const { data } = await supabase
    .from('site_settings')
    .select(
      'copy, hiw_intro, hiw_step1_title, hiw_step1_body, hiw_step2_title, hiw_step2_body, hiw_step3_title, hiw_step3_body, hiw_step4_title, hiw_step4_body, hiw_closing'
    )
    .eq('id', 1)
    .single()

  const s = resolveHowItWorks(
    normaliseCopy(data?.copy),
    locale,
    (data as LegacyHowItWorks) ?? null
  )

  return (
    <div>
      {/* The opening on the front page's sand, so the page starts in the
          site's colours rather than on bare white. */}
      <header className="bg-jf-sand text-jf-ink">
        <div className="rise max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-16 sm:pb-20">
          <div className="max-w-[52ch]">
            <p className="text-[11px] text-jf-ink-soft mb-4">{s.eyebrow}</p>
            <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] mb-6">{s.title}</h1>
            <p className="text-[14px] text-jf-ink-soft leading-[1.6] whitespace-pre-line">{s.intro}</p>
          </div>
        </div>
      </header>

      <div className="rise max-w-[1100px] mx-auto px-6 sm:px-8 pt-12 sm:pt-16 pb-20 sm:pb-28" style={{ animationDelay: '100ms' }}>
        {s.steps.map((step, i) => (
          <article
            key={`${i}-${step.title}`}
            className="grid grid-cols-12 gap-x-6 gap-y-3 py-8 sm:py-10 border-t border-border first:border-t-0"
          >
            {/* The numerals take the front page's accents in turn. */}
            <p className={`col-span-12 sm:col-span-2 text-[22px] sm:text-[26px] leading-none tabular-nums ${accent(i)}`}>
              {String(i + 1).padStart(2, '0')}.
            </p>
            <div className="col-span-12 sm:col-span-9 sm:col-start-4">
              <h2 className="text-[15px] text-ink mb-2 tracking-[-0.01em]">{step.title}</h2>
              <p className="text-[14px] text-ink-muted leading-[1.6] whitespace-pre-line max-w-[58ch]">
                {step.body}
              </p>
            </div>
          </article>
        ))}
      </div>

      {/* The closing note as a band of Sobre's olive, the way Sobre sets its
          slides: one strong colour to end on, with the way to the Loja in it. */}
      <section className="bg-[#677D36] text-white">
        <div className="max-w-[1100px] mx-auto px-6 sm:px-8 py-16 sm:py-24 grid grid-cols-12 gap-x-6 gap-y-5">
          <h2 className="col-span-12 sm:col-span-3 text-[24px] sm:text-[28px] leading-[1.15] tracking-[-0.02em]">
            {s.closingTitle}
          </h2>
          <div className="col-span-12 sm:col-span-8 sm:col-start-5">
            <p className="text-[15px] leading-[1.6] whitespace-pre-line max-w-[58ch]">{s.closing}</p>
            <Link
              href="/products"
              className="inline-block mt-10 border border-white text-white text-[13px] px-8 py-3 transition-[background-color,color,scale] duration-150 hover:bg-white hover:text-[#677D36] active:scale-[0.96]"
            >
              {s.cta}
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
