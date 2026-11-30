'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import { previewMarked } from '@/lib/preview'

/** Cookies send no events; reading on each render (every page change) is enough. */
const subscribe = () => () => {}

/**
 * A small reminder, in the corner of every page, that this is test mode
 * (lib/preview.ts): the shop is still closed to everyone else. It leads to
 * /entrar, where test mode is left.
 */
export function PreviewBadge() {
  const pathname = usePathname()
  const on = useSyncExternalStore(subscribe, previewMarked, () => false)
  if (!on || pathname.startsWith('/admin') || pathname.startsWith('/entrar')) return null

  return (
    <Link
      href="/entrar"
      // Under the cookie notice and the drawers (z-50), never over their buttons.
      className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#0D0D0D] px-3.5 py-2 text-[11px] tracking-[0.12em] uppercase text-[#F0E8D8] shadow-[0_2px_10px_rgba(0,0,0,0.18)] hover:bg-[#333]"
    >
      <span aria-hidden className="size-1.5 rounded-full bg-[#E8A27C]" />
      Modo de teste
    </Link>
  )
}
