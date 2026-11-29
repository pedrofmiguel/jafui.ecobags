'use client'

import React, { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { useT } from '@/components/i18n/I18nProvider'
import { Turnstile, readTurnstileToken, resetTurnstile } from '@/components/ui/Turnstile'
import { socialLinks } from '@/lib/social'

/**
 * Fields are rules rather than boxes, the same construction as the catalogue
 * search. On a white page a filled input is the heaviest object on screen,
 * which puts the form's chrome ahead of the message someone came to write.
 *
 * The two brand glyphs that used to sit beside the social links are gone.
 * They were hand-drawn SVG paths, and this design has no icon language of
 * its own outside the header's cart and wishlist controls, so the links are
 * set as type instead. It also matches how the footer lists the same three.
 */
export default function ContactosPage() {
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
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
    setError(null)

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
      // The server says why; the words are the dictionary's, so they follow
      // the language and can be changed in Textos.
      const reasons: Record<string, string> = {
        rejected: t.contact.errorRejected,
        tooMany: t.contact.errorTooMany,
        tooFast: t.contact.errorTooFast,
        required: t.contact.errorRequired,
        email: t.contact.errorEmail,
      }
      const reason = reasons[json.code] ?? t.contact.sendError
      // Shown in the form as well as the toast: a toast is transient, and a
      // failure someone has to act on should not disappear on a timer.
      setError(reason)
      toast.error(reason)
      return
    }

    setSent(true)
    toast.success(t.contact.sentToast)
  }

  // 16px text: under 16px, Safari on iPhone zooms the page in on every
  // field it focuses (the checkout's fields are 16px for the same reason).
  // The labels as the checkout's, 13px in ink: at 11px in grey they were
  // hard to read.
  const field =
    'w-full bg-transparent border-0 border-b border-border focus:border-ink pb-2 text-[16px] text-ink outline-none transition-colors duration-150'
  const label = 'block text-[13px] text-ink mb-2'

  return (
    <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">

      <header className="rise mb-16 sm:mb-20">
        <p className="text-[11px] text-ink-faint mb-4">{t.contact.eyebrow}</p>
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink">
          {t.contact.title}
        </h1>
      </header>

      <div className="rise grid grid-cols-1 lg:grid-cols-12 gap-x-8 gap-y-16" style={{ animationDelay: '100ms' }}>

        <div className="lg:col-span-7">
          {sent ? (
            <div className="border-t border-ink pt-10">
              <p className="text-[11px] text-ink-faint mb-3">{t.contact.sentEyebrow}</p>
              <p className="text-[20px] leading-tight tracking-[-0.01em] text-ink mb-3">
                {t.contact.sentTitle}
              </p>
              <p className="text-[14px] text-ink-muted leading-[1.6] max-w-[52ch]">
                {t.contact.sentBody}
              </p>
              <button
                onClick={() => setSent(false)}
                className="mt-8 text-[13px] text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
              >
                {t.contact.sendAnother}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="border-t border-ink pt-10 space-y-8">
              {/* Honeypot — positioned off-screen and hidden from assistive
                  tech, so only automated fillers ever reach it */}
              <div
                aria-hidden="true"
                className="absolute left-[-9999px] h-px w-px overflow-hidden"
              >
                <label htmlFor="company">Company</label>
                <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div>
                  <label htmlFor="name" className={label}>
                    {t.contact.name} *
                  </label>
                  <input id="name" name="name" required autoComplete="name" className={field} />
                </div>
                <div>
                  <label htmlFor="email" className={label}>
                    {t.contact.email} *
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    className={field}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="message" className={label}>
                  {t.contact.message} *
                </label>
                <textarea
                  id="message"
                  name="message"
                  required
                  rows={6}
                  className={`${field} resize-none`}
                />
              </div>

              <Turnstile />

              {error && (
                <p role="alert" className="text-[13px] text-[#B3261E]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="bg-ink text-paper text-[13px] px-10 py-3.5 transition-[background-color,scale] duration-150 hover:bg-ink-muted active:scale-[0.96] disabled:opacity-40 disabled:pointer-events-none"
              >
                {loading ? t.contact.sending : t.contact.send}
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-4 lg:col-start-9">
          <div className="border-t border-border pt-10">
            <p className="text-[12px] text-ink-muted mb-6">{t.contact.findUs}</p>

            <ul className="space-y-5">
              {socialLinks(t).map(({ label: name, handle, href, mail }) => (
                <li key={href}>
                  <p className="text-[12px] text-ink-muted mb-1">{name}</p>
                  <a
                    href={href}
                    target={mail ? undefined : '_blank'}
                    rel={mail ? undefined : 'noopener noreferrer'}
                    className="text-[14px] text-ink-muted hover:text-ink transition-colors duration-150"
                  >
                    {handle}
                  </a>
                </li>
              ))}
            </ul>

            <p className="mt-10 pt-6 border-t border-border text-[13px] text-ink-muted leading-[1.6]">
              {t.contact.replyTime}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
