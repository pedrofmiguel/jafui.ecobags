import type { Metadata } from 'next'
import { getT } from '@/lib/i18n/server'

/** The page itself is a client component, so its tab title is set here (Textos → Pesquisa e separadores). */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.contactTitle, description: t.meta.contactDescription }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
