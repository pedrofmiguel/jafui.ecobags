'use client'

import { createContext, useContext } from 'react'
import {
  DEFAULT_LOCALE,
  getDictionary,
  type Dictionary,
  type Locale,
} from '@/lib/i18n/dictionaries'

interface I18nValue {
  locale: Locale
  t: Dictionary
}

const I18nContext = createContext<I18nValue>({
  locale: DEFAULT_LOCALE,
  t: getDictionary(DEFAULT_LOCALE),
})

export function I18nProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale
  /**
   * Resolved on the server so client components get the same strings —
   * including any Portuguese copy the client edited in the backoffice.
   */
  dictionary: Dictionary
  children: React.ReactNode
}) {
  return (
    <I18nContext.Provider value={{ locale, t: dictionary }}>
      {children}
    </I18nContext.Provider>
  )
}

/** Translations inside client components. Server components use getT(). */
export function useT() {
  return useContext(I18nContext)
}
