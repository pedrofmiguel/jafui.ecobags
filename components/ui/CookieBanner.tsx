'use client'

import { useState } from 'react'
import { useT } from '@/components/i18n/I18nProvider'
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

  function respond(value: 'accepted' | 'declined') {
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // Nothing to persist to — hiding it for this session is enough.
    }
    setAnswered(true)
  }

  // Only checked after hydration; on the server there's no localStorage and
  // rendering the banner would cause a mismatch.
  if (!mounted || answered || hasStoredConsent()) return null

  return (
    <div
      role="dialog"
      aria-label={t.cookies.label}
      className="fixed bottom-0 left-0 right-0 z-50 bg-[#0D0D0D] border-t border-white/10"
    >
      <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
        <p className="text-[12px] text-[#D4C4A8]/70 leading-relaxed max-w-2xl">
          {t.cookies.text}
        </p>
        <div className="flex items-center gap-3 flex-shrink-0">
          <button
            onClick={() => respond('declined')}
            className="text-[10px] tracking-widest uppercase text-[#D4C4A8]/40 hover:text-[#D4C4A8] transition-colors px-3 py-2"
          >
            {t.cookies.decline}
          </button>
          <button
            onClick={() => respond('accepted')}
            className="text-[10px] tracking-widest uppercase bg-[#F0E8D8] text-[#0D0D0D] font-black px-5 py-2 hover:bg-white transition-colors"
          >
            {t.cookies.accept}
          </button>
        </div>
      </div>
    </div>
  )
}
