'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useT } from '@/components/i18n/I18nProvider'
import { PRIVACY_PATH } from '@/lib/legal'
import { useIsMounted } from '@/lib/hooks/useIsMounted'

const STORAGE_KEY = 'jafui_cookie_consent'

function hasStoredConsent() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null
  } catch {
    // Private browsing can throw on localStorage access — treat as consented
    // so we never trap someone behind an undismissable banner.
    return true
  }
}

export function CookieBanner() {
  const { t } = useT()
  const mounted = useIsMounted()
  const [answered, setAnswered] = useState(false)
  const [leaving, setLeaving] = useState(false)

  // The site keeps only what it needs to work (the language, the cart, the
  // favourites, this answer), none of which needs consent, so this is a
  // notice with a way to read more, not a choice: a "Recusar" that changed
  // nothing would have been a pretend one.
  function respond(value: 'accepted' | 'declined') {
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // Nothing to persist to — hiding it for this session is enough.
    }
    // Play the exit before unmounting. The timeout matches the transition
    // below; if it were shorter the banner would vanish mid-animation.
    setLeaving(true)
    setTimeout(() => setAnswered(true), 200)
  }

  // Only checked after hydration; on the server there's no localStorage and
  // rendering the banner would cause a mismatch.
  if (!mounted || answered || hasStoredConsent()) return null

  return (
    <div
      role="dialog"
      aria-label={t.cookies.label}
      className={`fixed bottom-0 left-0 right-0 z-50 bg-paper border-t border-border transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
        leaving ? 'opacity-0 translate-y-2' : 'rise opacity-100 translate-y-0'
      }`}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
        <p className="text-[12px] text-ink-muted leading-[1.55] max-w-2xl">
          {t.cookies.text}
        </p>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href={`${PRIVACY_PATH}#cookies`}
            className="text-[12px] text-ink-muted underline underline-offset-2 hover:text-ink px-4 py-2.5 transition-colors duration-150"
          >
            {t.cookies.more}
          </Link>
          <button
            onClick={() => respond('accepted')}
            className="text-[12px] bg-ink text-paper px-6 py-2.5 transition-[background-color,scale] duration-150 hover:bg-ink-muted active:scale-[0.96]"
          >
            {t.cookies.accept}
          </button>
        </div>
      </div>
    </div>
  )
}
