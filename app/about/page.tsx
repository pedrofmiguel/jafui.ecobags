import type { Metadata } from 'next'
import { AboutContent } from './AboutContent'
import { getLocale, getSiteCopy } from '@/lib/i18n/server'
import { aboutCopyFor } from '@/lib/copy'

export const metadata: Metadata = {
  title: 'Sobre — Jafui Ecobags',
  description:
    'Malas artesanais feitas de sofás, cortinas e tecidos reutilizados. Feitas à mão no Porto.',
}

export const revalidate = 60

export default async function AboutPage() {
  const [locale, copy] = await Promise.all([getLocale(), getSiteCopy()])
  return <AboutContent copy={aboutCopyFor(locale, copy)} />
}
