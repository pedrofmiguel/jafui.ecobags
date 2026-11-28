'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useT } from '@/components/i18n/I18nProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import { socialLinks } from '@/lib/social'
import { COMPLAINTS_BOOK_URL, PRIVACY_PATH, TERMS_PATH } from '@/lib/legal'

/**
 * Everything that was navigation is gone. The header already carries the
 * whole site, so repeating it down here was duplicate work pretending to be
 * content. What is left is the mark, where to find her, and the credit.
 */
export function Footer() {
  const { t } = useT()
  const pathname = usePathname()
  if (pathname === '/paused' || pathname === '/coming-soon') return null

  // The email is listed by its address, the others by name.
  const socials = socialLinks(t).map((s) => ({ ...s, label: s.mail ? s.handle : s.label }))

  return (
    <footer className="bg-ground">
      {/* On a phone the mark and the links sit side by side, and the small
          print wraps into a couple of short lines: stacked one under the
          other, the footer was taller than a phone screen. */}
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-10 pb-6 sm:pt-16 sm:pb-10 flex flex-row items-start sm:items-end justify-between gap-6 sm:gap-10">

        <Image
          src="/brand/jafui-mark-black.png"
          alt="Já Fui"
          width={609}
          height={604}
          className="w-11 h-auto"
        />

        <nav className="flex flex-col items-end gap-2 sm:gap-2.5">
          {socials.map((s) => (
            <a
              key={s.href}
              href={s.href}
              target={s.mail ? undefined : '_blank'}
              rel={s.mail ? undefined : 'noopener noreferrer'}
              className="text-[13px] text-ink-muted hover:text-ink transition-colors duration-150"
            >
              {s.label}
            </a>
          ))}
        </nav>
      </div>

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pb-4 sm:pb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 sm:gap-4">
        {/* 12px in the muted ink: at 11px in the faint grey it was barely legible.
            The small print sits beside the credit: the terms, the privacy
            policy and the Livro de Reclamações, which the law asks every
            shop in Portugal to link to. */}
        <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-0">
          <p className="text-[12px] text-ink-muted tabular-nums">
            © {new Date().getFullYear()} {t.footer.rights}
          </p>
          <Link href={TERMS_PATH} className="py-1.5 sm:py-2 text-[12px] text-ink-muted hover:text-ink transition-colors duration-150">
            {t.footer.terms}
          </Link>
          <Link href={PRIVACY_PATH} className="py-1.5 sm:py-2 text-[12px] text-ink-muted hover:text-ink transition-colors duration-150">
            {t.footer.privacy}
          </Link>
          <a
            href={COMPLAINTS_BOOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="py-1.5 sm:py-2 text-[12px] text-ink-muted hover:text-ink transition-colors duration-150"
          >
            {t.footer.complaints}
          </a>
        </div>

        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-4 -mr-3">
          <a
            href="https://ferreirah.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 sm:py-3 text-[12px] text-ink-muted hover:text-ink transition-colors duration-150"
          >
            made by ferreira.
          </a>
          <LanguageSwitcher />
        </div>
      </div>
    </footer>
  )
}
