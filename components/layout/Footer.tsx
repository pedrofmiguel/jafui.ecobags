'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useT } from '@/components/i18n/I18nProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import { socialLinks } from '@/lib/social'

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
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-16 pb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-10">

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
              target={s.mail ? undefined : '_blank'}
              rel={s.mail ? undefined : 'noopener noreferrer'}
              className="text-[13px] text-ink-muted hover:text-ink transition-colors duration-150"
            >
              {s.label}
            </a>
          ))}
        </nav>
      </div>

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* 12px in the muted ink: at 11px in the faint grey it was barely legible. */}
        <p className="text-[12px] text-ink-muted tabular-nums">
          © {new Date().getFullYear()} {t.footer.rights}
        </p>

        <div className="flex items-center gap-4 -mr-3">
          <a
            href="https://ferreirah.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="py-3 text-[12px] text-ink-muted hover:text-ink transition-colors duration-150"
          >
            made by ferreira.
          </a>
          <LanguageSwitcher />
        </div>
      </div>
    </footer>
  )
}
