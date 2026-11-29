import type { Metadata } from 'next'
import { getT } from '@/lib/i18n/server'
import { TextBody } from '@/components/legal/LegalPage'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.careTitle, description: t.meta.careDescription }
}

/**
 * How to wash a piece (client, 29 Nov 2026), linked in the footer. Simply a
 * title and the text, both from Textos, set as the legal pages set their
 * text, so the numbered steps read as a list.
 */
export default async function WashingInstructionsPage() {
  const t = await getT()
  return (
    <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">
      <h1 className="rise text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-10 sm:mb-12">
        {t.care.title}
      </h1>
      <div
        className="rise max-w-[62ch] space-y-5 text-[15px] sm:text-[16px] text-ink leading-[1.65] [&_ol]:space-y-2.5"
        style={{ animationDelay: '80ms' }}
      >
        <TextBody text={t.care.body} />
      </div>
    </div>
  )
}
