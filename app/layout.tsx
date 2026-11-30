import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { Geist_Mono } from 'next/font/google'
import './globals.css'
import { ConditionalShell } from '@/components/layout/ConditionalShell'
import { PauseWatcher } from '@/components/layout/PauseWatcher'
import { PreviewBadge } from '@/components/layout/PreviewBadge'
import { Toaster } from '@/components/ui/sonner'
import { CookieBanner } from '@/components/ui/CookieBanner'
import { I18nProvider } from '@/components/i18n/I18nProvider'
import { getLocale, getT } from '@/lib/i18n/server'

/**
 * Satoshi, the face the designer specified.
 *
 * Self-hosted rather than loaded from Fontshare's CDN: it is not on Google
 * Fonts, and a third-party stylesheet in the document head is a render-
 * blocking request to a host we do not control. next/font/local inlines the
 * @font-face and preloads the file from our own origin, so there is no
 * layout shift and no external dependency in the critical path.
 *
 * One variable file covers 300 to 900, which is smaller than the three
 * static weights this design would otherwise need. Italic is deliberately
 * not loaded: nothing in the frames uses it, and it would cost another 43 KB.
 *
 * Licence: Fontshare ITF Free Font Licence, commercial use permitted.
 * See app/fonts/SATOSHI-LICENSE.txt.
 *
 * The two Garamonds that used to set the About page are gone. A serif would
 * read as a different brand beside these frames.
 */
const satoshi = localFont({
  src: './fonts/Satoshi-Variable.woff2',
  variable: '--font-satoshi',
  weight: '300 900',
  display: 'swap',
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

/** The site's own title and description, for every page that sets none (Textos → Pesquisa e separadores). */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.siteTitle, description: t.meta.siteDescription, icons: ICONS }
}

const ICONS: Metadata['icons'] = {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
    other: [
      { rel: 'manifest', url: '/site.webmanifest' },
    ],
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [locale, dictionary] = await Promise.all([getLocale(), getT()])

  return (
    <html lang={locale} className={`${satoshi.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-screen flex flex-col bg-ground text-ink">
        <I18nProvider locale={locale} dictionary={dictionary}>
          <ConditionalShell>{children}</ConditionalShell>
          <Toaster />
          <CookieBanner />
          <PauseWatcher />
          <PreviewBadge />
        </I18nProvider>
      </body>
    </html>
  )
}
