import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { resolveHowItWorks, normaliseCopy, type LegacyHowItWorks } from '@/lib/copy'
import { getLocale } from '@/lib/i18n/server'

export const revalidate = 60

export const metadata: Metadata = { title: 'Como Funciona — Já Fui Ecobags' }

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
    <div className="max-w-2xl mx-auto px-4 py-20">

      {/* Header */}
      <div className="mb-16">
        <p className="text-[10px] tracking-[0.45em] uppercase text-[#D4C4A8]/50 mb-3">
          {s.eyebrow}
        </p>
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-[#F0E8D8] mb-6">
          {s.title}
        </h1>
        <p className="text-sm text-[#D4C4A8]/70 leading-relaxed whitespace-pre-line">{s.intro}</p>
      </div>

      {/* Steps — numbering and the connector line follow the list length */}
      <div className="space-y-0 mb-14">
        {s.steps.map((step, i) => (
          <div key={`${i}-${step.title}`} className="flex gap-6">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 flex items-center justify-center border border-[#D4C4A8]/30 text-[#D4C4A8]/60 text-[10px] tracking-widest flex-shrink-0">
                {String(i + 1).padStart(2, '0')}
              </div>
              {i < s.steps.length - 1 && (
                <div className="w-px flex-1 bg-[#D4C4A8]/15 my-2" />
              )}
            </div>
            <div className="pb-10">
              <p className="text-xs tracking-widest uppercase font-medium text-[#F0E8D8] mb-1.5">
                {step.title}
              </p>
              <p className="text-sm text-[#D4C4A8]/70 leading-relaxed whitespace-pre-line">
                {step.body}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Closing note */}
      <div className="border border-[#D4C4A8]/20 p-6 mb-10">
        <p className="text-sm text-[#D4C4A8]/70 leading-relaxed whitespace-pre-line">
          <span className="text-[#F0E8D8] tracking-widest uppercase text-xs font-medium block mb-2">
            {s.closingTitle}
          </span>
          {s.closing}
        </p>
      </div>

      {/* CTA */}
      <Link
        href="/products"
        className="inline-block border border-[#D4C4A8]/40 text-[#D4C4A8]/70 hover:text-[#F0E8D8] hover:border-[#D4C4A8]/70 text-[11px] tracking-widest uppercase px-8 py-3 transition-colors"
      >
        {s.cta}
      </Link>
    </div>
  )
}
