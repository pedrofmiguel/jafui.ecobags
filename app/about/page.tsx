import type { Metadata } from 'next'
import { AboutContent } from './AboutContent'
import { createClient } from '@/lib/supabase/server'
import { getLocale, getSiteCopy, getT } from '@/lib/i18n/server'
import { aboutCopyFor } from '@/lib/copy'
import { slugify } from '@/lib/slug'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.aboutTitle, description: t.meta.aboutDescription }
}

export const revalidate = 60

export default async function AboutPage() {
  const supabase = await createClient()
  const [locale, copy, t, { data: types }] = await Promise.all([
    getLocale(),
    getSiteCopy(),
    getT(),
    supabase.from('product_categories').select('id, name'),
  ])

  // O Que Criamos stores the types picked for each piece by id; the Loja
  // filters by the slug of the type's name, the same slugify it uses itself.
  const typeSlugs = Object.fromEntries(
    ((types ?? []) as { id: string; name: string }[]).map((c) => [c.id, slugify(c.name)])
  )

  return <AboutContent copy={aboutCopyFor(locale, copy)} tag={t.home.eyebrow} typeSlugs={typeSlugs} />
}
