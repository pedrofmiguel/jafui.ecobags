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

/**
 * PT / EN. Each choice is a 44px target whatever its type size, so it is
 * easy to hit on a phone, and the language not chosen is set in the muted
 * ink rather than the faint one, so the switch reads as a control.
 *
 * `size` is the type: 'sm' in the footer and the desktop header, 'lg' in
 * the phone menu. `tone` follows the header over dark sections.
 */
export function LanguageSwitcher({
  className = '',
  size = 'sm',
  tone = 'dark',
}: {
  className?: string
  size?: 'sm' | 'lg'
  tone?: 'dark' | 'light'
}) {
  const { locale, t } = useT()
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function switchTo(next: Locale) {
    if (next === locale) return

    // Server components read this cookie, so refresh after setting it.
    persistLocale(next)
    startTransition(() => router.refresh())
  }

  const text = size === 'lg' ? 'text-[18px]' : 'text-[13px]'
  const current = tone === 'light' ? 'text-paper' : 'text-ink'
  const other = tone === 'light' ? 'text-paper/75 hover:text-paper' : 'text-ink-muted hover:text-ink'
  const divider = tone === 'light' ? 'text-paper/50' : 'text-ink-faint'

  return (
    <div
      className={`flex items-center ${pending ? 'opacity-60' : ''} ${className}`}
      role="group"
      aria-label={t.common.language}
    >
      {LOCALES.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && (
            <span aria-hidden className={`${text} ${divider}`}>
              /
            </span>
          )}
          <button
            type="button"
            onClick={() => switchTo(l)}
            aria-current={l === locale ? 'true' : undefined}
            className={`inline-grid place-items-center min-w-11 h-11 ${text} uppercase transition-[color,scale] duration-150 active:scale-[0.96] ${
              l === locale ? `${current} font-medium` : other
            }`}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  )
}
