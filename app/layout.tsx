import type { Metadata } from 'next'
import { Geist, Geist_Mono, Cormorant_Garamond, EB_Garamond } from 'next/font/google'
import './globals.css'
import { ConditionalShell } from '@/components/layout/ConditionalShell'
import { PauseWatcher } from '@/components/layout/PauseWatcher'
import { Toaster } from '@/components/ui/sonner'
import { CookieBanner } from '@/components/ui/CookieBanner'
import { I18nProvider } from '@/components/i18n/I18nProvider'
import { getLocale, getT } from '@/lib/i18n/server'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

// Display serif for headings. Italics are loaded because the two-tone
// heading treatment ("A Nossa *Essência*") depends on them.
const cormorant = Cormorant_Garamond({
  variable: '--font-cormorant',
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  style: ['normal', 'italic'],
})

// Text serif. Cormorant is too delicate at body sizes.
const ebGaramond = EB_Garamond({
  variable: '--font-eb-garamond',
  subsets: ['latin'],
  style: ['normal', 'italic'],
})

export const metadata: Metadata = {
  title: 'Jafui Ecobags — Artesanal com Tecidos Reutilizados',
  description:
    'Malas artesanais únicas feitas de sofás, cortinas e tecidos reutilizados. Feitas com amor no Porto.',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
    other: [
      { rel: 'manifest', url: '/site.webmanifest' },
    ],
  },
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [locale, dictionary] = await Promise.all([getLocale(), getT()])

  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} ${ebGaramond.variable} antialiased`}>
      <body className="min-h-screen flex flex-col bg-[#0D0D0D] text-[#F0E8D8]">
        <I18nProvider locale={locale} dictionary={dictionary}>
          <ConditionalShell>{children}</ConditionalShell>
          <Toaster />
          <CookieBanner />
          <PauseWatcher />
        </I18nProvider>
      </body>
    </html>
  )
}
