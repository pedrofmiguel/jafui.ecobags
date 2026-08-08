'use client'

import { useState, useEffect } from 'react'
import { useT } from '@/components/i18n/I18nProvider'

const STORAGE_KEY = 'jafui_cookie_consent'

export function CookieBanner() {
  const [visible, setVisible] = useState(false)
  const { t } = useT()

  useEffect(() => {
    if (!localStorage.getItem(STORAGE_KEY)) {
      setVisible(true)
    }
  }, [])

  function accept() {
    localStorage.setItem(STORAGE_KEY, 'accepted')
    setVisible(false)
  }

  function decline() {
    localStorage.setItem(STORAGE_KEY, 'declined')
    setVisible(false)
  }

  if (!visible) return null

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
            onClick={decline}
            className="text-[10px] tracking-widest uppercase text-[#D4C4A8]/40 hover:text-[#D4C4A8] transition-colors px-3 py-2"
          >
            {t.cookies.decline}
          </button>
          <button
            onClick={accept}
            className="text-[10px] tracking-widest uppercase bg-[#F0E8D8] text-[#0D0D0D] font-black px-5 py-2 hover:bg-white transition-colors"
          >
            {t.cookies.accept}
          </button>
        </div>
      </div>
    </div>
  )
}
