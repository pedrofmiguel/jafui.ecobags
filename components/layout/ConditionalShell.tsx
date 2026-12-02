'use client'

import { usePathname } from 'next/navigation'
import { Navbar, BARE_PATHS } from './Navbar'
import { Footer } from './Footer'
import { useT } from '@/components/i18n/I18nProvider'
import { ANNOUNCEMENT_HEIGHT, announcementText } from '@/lib/announcement'

/**
 * The header, the page and the footer. When the bar above the menu shows,
 * its height is --jf-bar on everything here: the header moves down by it,
 * the page starts that much lower, and the full-screen layouts (the front
 * page's opening, Sobre's slides) take it off the screen's height. Hidden,
 * or on a page without the header, it is 0 and nothing moves.
 */
export function ConditionalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { t } = useT()
  const isAdmin = pathname.startsWith('/admin')

  if (isAdmin) return <>{children}</>

  const announcement = BARE_PATHS.includes(pathname) ? null : announcementText(t)

  return (
    <div className="contents" style={{ '--jf-bar': announcement ? ANNOUNCEMENT_HEIGHT : '0px' } as React.CSSProperties}>
      <Navbar announcement={announcement} />
      <main className="flex-1 pt-[var(--jf-bar)]">{children}</main>
      <Footer />
    </div>
  )
}
