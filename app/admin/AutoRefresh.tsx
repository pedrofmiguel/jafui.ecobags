'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Re-reads the page from the server every so often, so a new order shows up
 * without her reloading. Only on the pages that mount it (the Painel and the
 * order list), which have nothing to edit: no other admin page refreshes
 * itself, so no form she is filling in is ever touched.
 *
 * router.refresh() swaps in the new data and keeps what is on the page: the
 * search box text, the scroll position. It still waits while she is typing
 * in a box, and stops while the tab is hidden; on coming back to the tab,
 * the page catches up at once.
 */
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter()
  const last = useRef(0)

  useEffect(() => {
    const every = seconds * 1000
    last.current = Date.now()

    const typing = () => {
      const el = document.activeElement as HTMLElement | null
      return !!el && (el.matches('input, textarea, select') || el.isContentEditable)
    }

    const refresh = () => {
      if (document.visibilityState !== 'visible' || typing()) return
      last.current = Date.now()
      router.refresh()
    }

    const timer = setInterval(refresh, every)
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - last.current >= every) refresh()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [router, seconds])

  return null
}
