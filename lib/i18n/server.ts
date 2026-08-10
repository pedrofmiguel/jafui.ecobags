import { cookies } from 'next/headers'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { applyCopy, type SiteCopy } from '@/lib/copy'
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  getDictionary,
  isLocale,
  type Dictionary,
  type Locale,
} from './dictionaries'

/** Current locale from the cookie. Server components only. */
export async function getLocale(): Promise<Locale> {
  const store = await cookies()
  const value = store.get(LOCALE_COOKIE)?.value
  return isLocale(value) ? value : DEFAULT_LOCALE
}

/**
 * Client-edited copy. Wrapped in React's cache() so multiple components
 * calling getT() in one render share a single query.
 *
 * Returns null on failure — the site falls back to the built-in strings
 * rather than rendering blanks.
 */
export const getSiteCopy = cache(async (): Promise<SiteCopy | null> => {
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('site_settings')
      .select('copy')
      .eq('id', 1)
      .single()
    return (data?.copy as SiteCopy) ?? null
  } catch {
    return null
  }
})

/**
 * Dictionary for the current request, with the client's Portuguese copy
 * folded in. Server components only.
 */
export async function getT(): Promise<Dictionary> {
  const locale = await getLocale()
  const dict = getDictionary(locale)

  // English never needs a database round-trip — it always uses the file.
  if (locale !== 'pt') return dict

  return applyCopy(dict, locale, await getSiteCopy())
}
