import { cookies } from 'next/headers'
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

/** Dictionary for the current request. Server components only. */
export async function getT(): Promise<Dictionary> {
  return getDictionary(await getLocale())
}
