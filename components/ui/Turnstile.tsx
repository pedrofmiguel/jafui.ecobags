'use client'

import { useEffect, useRef } from 'react'
import Script from 'next/script'

declare global {
  interface Window {
    turnstile?: {
      reset: (container?: string | HTMLElement) => void
    }
  }
}

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

/**
 * Cloudflare Turnstile widget.
 *
 * Renders nothing when no site key is configured, so local development and
 * preview builds without keys still work — the server fails open to match.
 *
 * The widget injects a hidden input named `cf-turnstile-response`; read the
 * token from there on submit. Tokens are single-use and expire after 300s,
 * so call `resetTurnstile()` after a failed submit or the visitor can't retry.
 */
export function Turnstile({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  // Clean up on unmount so a remount doesn't leave a stale widget behind.
  useEffect(() => {
    const node = ref.current
    return () => {
      if (node) node.innerHTML = ''
    }
  }, [])

  if (!TURNSTILE_SITE_KEY) return null

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="lazyOnload"
      />
      <div
        ref={ref}
        className={`cf-turnstile ${className}`}
        data-sitekey={TURNSTILE_SITE_KEY}
        /* Light, not "auto". The site is locked to a white ground, so
           following the visitor's OS preference would drop a dark widget
           into the middle of a white form. */
        data-theme="light"
      />
    </>
  )
}

/** Reads the token Turnstile injected into the form. */
export function readTurnstileToken(form: HTMLFormElement): string | undefined {
  const input = form.querySelector<HTMLInputElement>('[name="cf-turnstile-response"]')
  return input?.value || undefined
}

/** Tokens are single-use — reset after a failure so the visitor can retry. */
export function resetTurnstile() {
  try {
    window.turnstile?.reset()
  } catch {
    // Widget not mounted (no site key configured) — nothing to reset.
  }
}
