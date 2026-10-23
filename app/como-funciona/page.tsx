import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { resolveHowItWorks, normaliseCopy, type LegacyHowItWorks } from '@/lib/copy'
import { getLocale, getT } from '@/lib/i18n/server'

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
    <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">

      <header className="rise max-w-[52ch] mb-20 sm:mb-28">
        <p className="text-[11px] text-ink-faint mb-4">{s.eyebrow}</p>
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-6">
          {s.title}
        </h1>
        <p className="text-[14px] text-ink-muted leading-[1.6] whitespace-pre-line">{s.intro}</p>
      </header>

      <div className="rise" style={{ animationDelay: '100ms' }}>
        {s.steps.map((step, i) => (
          <article
            key={`${i}-${step.title}`}
            className="grid grid-cols-12 gap-x-6 gap-y-3 py-8 sm:py-10 border-t border-border"
          >
            <p className="col-span-12 sm:col-span-2 text-[22px] sm:text-[26px] leading-none text-ink-faint tabular-nums">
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

      {/* Grouped by a rule and space rather than boxed. A bordered panel was
          the only framed object on the page and read as a warning notice. */}
      <section className="rise grid grid-cols-12 gap-x-6 gap-y-3 pt-10 mt-4 border-t border-ink">
        <h2 className="col-span-12 sm:col-span-3 text-[15px] text-ink tracking-[-0.01em]">
          {s.closingTitle}
        </h2>
        <p className="col-span-12 sm:col-span-8 sm:col-start-4 text-[14px] text-ink-muted leading-[1.6] whitespace-pre-line max-w-[58ch]">
          {s.closing}
        </p>
      </section>

      <Link
        href="/products"
        className="inline-block mt-16 border border-ink text-ink text-[13px] px-8 py-3 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
      >
        {s.cta}
      </Link>
    </div>
  )
}
