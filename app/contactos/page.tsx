'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Mail } from 'lucide-react'
import { useT } from '@/components/i18n/I18nProvider'
import { Turnstile, readTurnstileToken, resetTurnstile } from '@/components/ui/Turnstile'

function InstagramIcon({ size = 15, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

function FacebookIcon({ size = 15, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  )
}

const SOCIAL = [
  {
    icon: InstagramIcon,
    label: 'Instagram',
    handle: '@jafui.ecobags',
    href: 'https://www.instagram.com/jafui.ecobags/',
  },
  {
    icon: FacebookIcon,
    label: 'Facebook',
    handle: 'Atelier Já Fui',
    href: 'https://www.facebook.com/p/Atelier-J%C3%A1-Fui-61579929422040/',
  },
  {
    icon: Mail,
    label: 'Email',
    handle: 'jafui.ecobags@gmail.com',
    href: 'mailto:jafui.ecobags@gmail.com',
  },
]

export default function ContactosPage() {
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { t } = useT()
  // Set on mount rather than during render — Date.now() is impure, and the
  // effect below is the only thing that needs to seed it.
  const mountedAt = useRef<number>(0)

  // Reset timestamp on each mount so back-navigation restarts the timer
  useEffect(() => {
    mountedAt.current = Date.now()
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)

    const form = e.currentTarget
    const data = new FormData(form)

    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.get('name'),
        email: data.get('email'),
        message: data.get('message'),
        company: data.get('company'),            // honeypot
        _ts: mountedAt.current,                  // timestamp
        turnstileToken: readTurnstileToken(form),
      }),
    })

    const json = await res.json()
    setLoading(false)

    if (!res.ok) {
      // Turnstile tokens are single-use — without this the retry always fails.
      resetTurnstile()
      toast.error(json.error ?? t.contact.sendError)
      return
    }

    setSent(true)
    toast.success(t.contact.sentToast)
  }

  return (
    <div className="bg-[#F0E8D8] min-h-screen">
    <div className="max-w-4xl mx-auto px-4 py-16">
      <div className="mb-12 text-center">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">{t.contact.eyebrow}</p>
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-ink">{t.contact.title}</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-12">
        {/* Form */}
        <div>
          {sent ? (
            <div className="py-16 text-center">
              <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">{t.contact.sentEyebrow}</p>
              <p className="text-xl font-light tracking-wide text-ink mb-3">{t.contact.sentTitle}</p>
              <p className="text-sm text-[#8C7D67]">
                {t.contact.sentBody}
              </p>
              <button
                onClick={() => setSent(false)}
                className="mt-8 text-[10px] tracking-widest uppercase text-ink/50 hover:text-ink transition-colors"
              >
                {t.contact.sendAnother}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Honeypot — positioned off-screen and hidden from assistive
                  tech, so only automated fillers ever reach it */}
              <div
                aria-hidden="true"
                className="absolute left-[-9999px] h-px w-px overflow-hidden"
              >
                <label htmlFor="company">Company</label>
                <input
                  id="company"
                  name="company"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">{t.contact.name} *</Label>
                  <Input
                    name="name"
                    required
                    className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">{t.contact.email} *</Label>
                  <Input
                    name="email"
                    required
                    type="email"
                    className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">{t.contact.message} *</Label>
                <Textarea
                  name="message"
                  required
                  rows={6}
                  className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm resize-none"
                />
              </div>

              <Turnstile />

              <Button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-12 px-10"
              >
                {loading ? t.contact.sending : t.contact.send}
              </Button>
            </form>
          )}
        </div>

        {/* Social + email */}
        <div className="space-y-6">
          <div>
            <p className="text-[10px] tracking-widest uppercase text-ink mb-4">{t.contact.findUs}</p>
            <div className="space-y-3">
              {SOCIAL.map(({ icon: Icon, label, handle, href }: { icon: React.ComponentType<{ size?: number; className?: string }>, label: string, handle: string, href: string }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith('mailto') ? undefined : '_blank'}
                  rel={href.startsWith('mailto') ? undefined : 'noopener noreferrer'}
                  className="flex items-center gap-3 group"
                >
                  <div className="w-9 h-9 flex items-center justify-center bg-[#D5C5B0] group-hover:bg-ink transition-colors flex-shrink-0">
                    <Icon size={15} className="text-ink group-hover:text-[#F7F3EE] transition-colors" />
                  </div>
                  <div>
                    <p className="text-[10px] tracking-widest uppercase text-[#8C7D67]">{label}</p>
                    <p className="text-sm text-ink group-hover:text-[#8C7D67] transition-colors">{handle}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#A89880]/30">
            <p className="text-xs text-[#8C7D67] leading-relaxed">
              {t.contact.replyTime}
            </p>
          </div>
        </div>
      </div>
    </div>
    </div>
  )
}
