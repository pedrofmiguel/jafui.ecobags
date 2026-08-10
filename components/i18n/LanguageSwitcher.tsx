'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { useT } from './I18nProvider'
import { LOCALES, LOCALE_COOKIE, type Locale } from '@/lib/i18n/dictionaries'

const ONE_YEAR = 60 * 60 * 24 * 365

/** Module scope: writing document.cookie is a browser API call, not component state. */
function persistLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR}; SameSite=Lax`
}

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { locale, t } = useT()
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function switchTo(next: Locale) {
    if (next === locale) return

    // Server components read this cookie, so refresh after setting it.
    persistLocale(next)
    startTransition(() => router.refresh())
  }

  return (
    <div
      className={`flex items-center gap-1 ${pending ? 'opacity-60' : ''} ${className}`}
      role="group"
      aria-label={t.common.language}
    >
      {LOCALES.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span className="text-[#D4C4A8]/25 mx-1 text-[10px]">/</span>}
          <button
            type="button"
            onClick={() => switchTo(l)}
            aria-current={l === locale ? 'true' : undefined}
            className={`text-[10px] tracking-[0.2em] uppercase transition-colors ${
              l === locale
                ? 'text-[#F0E8D8]'
                : 'text-[#D4C4A8]/45 hover:text-[#D4C4A8]'
            }`}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  )
}
