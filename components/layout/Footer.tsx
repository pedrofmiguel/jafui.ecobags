'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useT } from '@/components/i18n/I18nProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import { socialLinks } from '@/lib/social'
import { CARE_PATH, COMPLAINTS_BOOK_URL, PRIVACY_PATH, TERMS_LIVE, TERMS_PATH } from '@/lib/legal'

/**
 * A footer link. On a phone each one is 44px tall, the size a finger can
 * be trusted to hit; the air that used to sit between the lines is now
 * inside the links, so the footer is no taller for it. From sm up, with a
 * pointer, the links shrink back to their text and sit close.
 *
 * Pressed, a link dims, so a tap is seen to have landed (a phone has no
 * hover to show it).
 */
const LINK =
  'inline-flex items-center min-h-11 sm:min-h-0 text-ink-muted hover:text-ink active:opacity-50 transition-[color,opacity] duration-150'

/**
 * Everything that was navigation is gone. The header already carries the
 * whole site, so repeating it down here was duplicate work pretending to be
 * content. What is left is the mark, where to find her, and the credit.
 */
export function Footer() {
  const { t } = useT()
  const pathname = usePathname()
  if (pathname === '/paused' || pathname === '/coming-soon' || pathname === '/entrar') return null

  // The email is listed by its address, the others by name.
  const socials = socialLinks(t).map((s) => ({ ...s, label: s.mail ? s.handle : s.label }))

  return (
    <footer className="bg-ground">
      {/* On a phone the mark and the links sit side by side, the links two
          to a line where they fit, and the small print wraps into a couple
          of short lines: stacked one under the other, the footer was taller
          than a phone screen. */}
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-5 pb-1 sm:pt-10 sm:pb-6 flex flex-row items-start sm:items-end justify-between gap-6 sm:gap-10">

        <Image
          src="/brand/jafui-mark-black.png"
          alt="Já Fui"
          width={609}
          height={604}
          className="w-11 h-auto mt-2.5 sm:mt-0"
        />

        <nav className="flex flex-row flex-wrap justify-end gap-x-5 sm:flex-col sm:items-end sm:gap-1">
          {socials.map((s) => (
            <a
              key={s.href}
              href={s.href}
              target={s.mail ? undefined : '_blank'}
              rel={s.mail ? undefined : 'noopener noreferrer'}
              className={`${LINK} text-[13px]`}
            >
              {s.label}
            </a>
          ))}
        </nav>
      </div>

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pb-2 sm:pb-5 flex flex-col sm:flex-row items-start sm:items-center justify-between sm:gap-4">
        {/* 12px in the muted ink: at 11px in the faint grey it was barely legible.
            The small print sits beside the credit: the washing instructions,
            the terms, the privacy policy and the Livro de Reclamações, which
            the law asks every shop in Portugal to link to. */}
        <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-5">
          <p className="text-[12px] text-ink-muted tabular-nums">
            © {new Date().getFullYear()} {t.footer.rights}
          </p>
          <Link href={CARE_PATH} className={`${LINK} sm:py-2 text-[12px]`}>
            {t.footer.care}
          </Link>
          {TERMS_LIVE && (
            <Link href={TERMS_PATH} className={`${LINK} sm:py-2 text-[12px]`}>
              {t.footer.terms}
            </Link>
          )}
          <Link href={PRIVACY_PATH} className={`${LINK} sm:py-2 text-[12px]`}>
            {t.footer.privacy}
          </Link>
          <a
            href={COMPLAINTS_BOOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`${LINK} sm:py-2 text-[12px]`}
          >
            {t.footer.complaints}
          </a>
        </div>

        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-4 -mr-3">
          <a
            href="https://ferreirah.tech"
            target="_blank"
            rel="noopener noreferrer"
            className={`${LINK} sm:py-2 text-[12px]`}
          >
            made by ferreira.
          </a>
          <LanguageSwitcher />
        </div>
      </div>
    </footer>
  )
}
