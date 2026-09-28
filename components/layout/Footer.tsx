'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useT } from '@/components/i18n/I18nProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'

/**
 * Everything that was navigation is gone. The header already carries the
 * whole site, so repeating it down here was duplicate work pretending to be
 * content. What is left is the mark, where to find her, and the credit.
 */
export function Footer() {
  const { t } = useT()
  const pathname = usePathname()
  if (pathname === '/paused' || pathname === '/coming-soon') return null

  const socials = [
    { href: 'https://www.instagram.com/jafui.ecobags/', label: 'Instagram' },
    { href: 'https://www.facebook.com/p/Atelier-J%C3%A1-Fui-61579929422040/', label: 'Facebook' },
    { href: 'mailto:jafui.ecobags@gmail.com', label: 'jafui.ecobags@gmail.com' },
  ]

  return (
    <footer className="bg-ground">
      <div className="max-w-[1400px] mx-auto px-6 sm:px-8 pt-16 pb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-10">

        <Image
          src="/brand/jafui-mark-black.png"
          alt="Já Fui"
          width={609}
          height={604}
          className="w-11 h-auto"
        />

        <nav className="flex flex-col sm:items-end gap-2.5">
          {socials.map((s) => (
            <a
              key={s.href}
              href={s.href}
              target={s.href.startsWith('mailto:') ? undefined : '_blank'}
              rel={s.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
              className="text-[13px] text-ink-muted hover:text-ink transition-colors duration-150"
            >
              {s.label}
            </a>
          ))}
        </nav>
      </div>

      <div className="max-w-[1400px] mx-auto px-6 sm:px-8 pb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-[11px] text-ink-faint tabular-nums">
          © {new Date().getFullYear()} Já Fui. {t.footer.rights}
        </p>

        <div className="flex items-center gap-6">
          <a
            href="https://ferreirah.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-ink-faint hover:text-ink transition-colors duration-150"
          >
            made by ferreira.
          </a>
          <LanguageSwitcher />
        </div>
      </div>
    </footer>
  )
}
