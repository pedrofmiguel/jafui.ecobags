import type { Metadata } from 'next'
import { getT } from '@/lib/i18n/server'
import { LegalPage } from '@/components/legal/LegalPage'
import { legalVars, termsSections } from '@/lib/legal'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.termsTitle }
}

export default async function TermsPage() {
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
