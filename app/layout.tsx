import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { PauseWatcher } from '@/components/layout/PauseWatcher'
import { Toaster } from '@/components/ui/sonner'
import { CookieBanner } from '@/components/ui/CookieBanner'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Jafui Ecobags — Artesanal com Tecidos Reutilizados',
  description:
    'Malas artesanais únicas feitas de sofás, cortinas e tecidos reutilizados. Feitas com amor no Porto.',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-screen flex flex-col bg-[#0D0D0D] text-[#F0E8D8]">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <Toaster />
        <CookieBanner />
        <PauseWatcher />
      </body>
    </html>
  )
}
