import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getT } from '@/lib/i18n/server'
import { LegalPage } from '@/components/legal/LegalPage'
import { legalVars, termsSections, TERMS_LIVE } from '@/lib/legal'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.termsTitle }
}

export default async function TermsPage() {
  // Hidden until its text is ready (lib/legal.ts).
  if (!TERMS_LIVE) notFound()
  const t = await getT()
  return (
    <LegalPage
      title={t.terms.title}
      updated={t.terms.updated}
      intro={t.terms.intro}
      sections={termsSections(t)}
      vars={legalVars(t)}
    />
  )
}
