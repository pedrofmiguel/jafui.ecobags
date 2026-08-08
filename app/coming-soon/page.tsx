import type { Metadata } from 'next'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getT } from '@/lib/i18n/server'

export const revalidate = 0

export const metadata: Metadata = {
  title: 'Em breve — Já Fui Ecobags',
  robots: { index: false, follow: false },
}

const SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/jafui.ecobags/' },
  { label: 'Facebook', href: 'https://www.facebook.com/p/Atelier-J%C3%A1-Fui-61579929422040/' },
  { label: 'Email', href: 'mailto:jafui.ecobags@gmail.com' },
]

export default async function ComingSoonPage() {
  const t = await getT()
  const supabase = await createClient()
  const { data: settings } = await supabase
    .from('site_settings')
    .select('is_paused, site_mode')
    .eq('id', 1)
    .single()

  const mode = settings?.site_mode ?? (settings?.is_paused ? 'paused' : 'active')

  // Mode changed while someone sat on this page — send them where they belong.
  if (mode !== 'coming_soon') redirect(mode === 'paused' ? '/paused' : '/')

  return (
    <div className="min-h-screen bg-[#000000] flex flex-col items-center justify-center px-6 text-center">

      <Image
        src="/web-app-manifest-512x512.png"
        alt="Já Fui"
        width={512}
        height={512}
        className="w-[clamp(200px,55vw,380px)] h-auto"
        style={{ animation: 'fade-up 0.85s cubic-bezier(0.22,1,0.36,1) 0.1s both' }}
        priority
      />

      <h1
        className="mt-10 text-2xl md:text-3xl font-light tracking-[0.35em] uppercase text-[#F0E8D8]"
        style={{ animation: 'fade-up 0.7s cubic-bezier(0.22,1,0.36,1) 0.3s both' }}
      >
        {t.comingSoon.title}
      </h1>

      <p
        className="mt-5 text-sm tracking-[0.15em] text-[#D4C4A8]/60 max-w-xs leading-relaxed"
        style={{ animation: 'fade-up 0.7s cubic-bezier(0.22,1,0.36,1) 0.45s both' }}
      >
        {t.comingSoon.body}<br />{t.comingSoon.bodySecond}
      </p>

      <div
        className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3"
        style={{ animation: 'fade-up 0.7s cubic-bezier(0.22,1,0.36,1) 0.6s both' }}
      >
        {SOCIALS.map((s) => (
          <a
            key={s.label}
            href={s.href}
            target={s.href.startsWith('mailto:') ? undefined : '_blank'}
            rel="noopener noreferrer"
            className="text-[11px] tracking-[0.3em] uppercase text-[#D4C4A8]/50 hover:text-[#F0E8D8] transition-colors"
          >
            {s.label}
          </a>
        ))}
      </div>

      <div className="mt-14 w-8 h-px bg-[#D4C4A8]/20" />
    </div>
  )
}
