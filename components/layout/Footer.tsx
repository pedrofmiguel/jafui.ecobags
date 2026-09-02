'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useT } from '@/components/i18n/I18nProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'

export function Footer() {
  const { t } = useT()
  const pathname = usePathname()
  if (pathname === '/paused' || pathname === '/coming-soon') return null

  return (
    <footer className="bg-[#0D0D0D] border-t border-white/10">
      <div className="max-w-6xl mx-auto px-4 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">

        <div>
          {/* Mini brand mark */}
          <div className="inline-flex items-center justify-center border border-dashed border-[#D4C4A8]/40 px-3 py-1 mb-4">
            <span className="font-black tracking-[0.25em] uppercase text-[#F0E8D8] text-xs">JAFUI</span>
          </div>
          <p className="text-sm text-[#D4C4A8]/50 leading-relaxed max-w-xs whitespace-pre-line">
            {t.footer.tagline}
          </p>
        </div>

        <div>
          <p className="text-[10px] tracking-[0.4em] uppercase text-[#D4C4A8]/40 mb-5">
            {t.footer.navigate}
          </p>
          <ul className="space-y-3">
            {[
              { href: '/', label: t.nav.shop },
              { href: '/about', label: t.nav.about },
              { href: '/where-to-find', label: t.nav.whereToFind },
              { href: '/wishlist', label: t.nav.wishlist },
              { href: '/como-funciona', label: t.nav.howItWorks },
              { href: '/contactos', label: t.nav.contact },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-[#D4C4A8]/60 hover:text-[#F0E8D8] transition-colors tracking-wide">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[10px] tracking-[0.4em] uppercase text-[#D4C4A8]/40 mb-5">
            {t.footer.follow}
          </p>
          <div className="flex flex-col gap-3">
            <a href="https://www.instagram.com/jafui.ecobags/" target="_blank" rel="noopener noreferrer"
              className="text-sm text-[#D4C4A8]/60 hover:text-[#F0E8D8] transition-colors tracking-wide">
              Instagram
            </a>
            <a href="https://www.facebook.com/p/Atelier-J%C3%A1-Fui-61579929422040/" target="_blank" rel="noopener noreferrer"
              className="text-sm text-[#D4C4A8]/60 hover:text-[#F0E8D8] transition-colors tracking-wide">
              Facebook
            </a>
            <a href="mailto:jafui.ecobags@gmail.com"
              className="text-sm text-[#D4C4A8]/60 hover:text-[#F0E8D8] transition-colors tracking-wide mt-1">
              jafui.ecobags@gmail.com
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 py-5 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6">
        <p className="text-[10px] text-[#D4C4A8]/25 tracking-[0.4em] uppercase">
          © {new Date().getFullYear()} Jafui Ecobags — {t.footer.rights}
        </p>
        <LanguageSwitcher />
      </div>
    </footer>
  )
}
