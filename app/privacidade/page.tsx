import type { Metadata } from 'next'
import { getT } from '@/lib/i18n/server'
import { LegalPage } from '@/components/legal/LegalPage'
import { legalVars, privacySections } from '@/lib/legal'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.privacyTitle }
}

export default async function PrivacyPage() {
  const t = await getT()
  return (
    <LegalPage
      title={t.privacy.title}
      updated={t.privacy.updated}
      intro={t.privacy.intro}
      sections={privacySections(t)}
      vars={legalVars(t)}
    />
  )
}
