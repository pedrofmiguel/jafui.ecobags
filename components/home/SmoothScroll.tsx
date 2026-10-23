'use client'

import { useEffect } from 'react'
import { ReactLenis, useLenis } from 'lenis/react'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import 'lenis/dist/lenis.css'

/**
 * Smooth, slowed-down wheel scrolling for the front page, through Lenis (the
 * library integratedbio.com uses). The page still scrolls natively, so sticky
 * positioning and IntersectionObserver behave exactly as before; Lenis only
 * eases the wheel's input into it.
 *
 * - `lerp` is how much of the remaining distance each frame covers. Below
 *   the 0.1 default the page glides further after the wheel stops.
 * - `wheelMultiplier` under 1 moves the page less per notch: slower.
 * - Touch is left native (no `syncTouch`): a phone's own momentum already
 *   feels right, and replacing it feels wrong.
 * - Lenis honours `prefers-reduced-motion` by itself and drops the smoothing.
 * - It runs on GSAP's clock rather than its own (see RunOnGsapClock), so the
 *   pinned and scrubbed sections read the same scroll position Lenis paints.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.06,
        wheelMultiplier: 0.8,
        autoRaf: false,
        // A scrollable list inside a drawer scrolls itself, not the page.
        allowNestedScroll: true,
        prevent: (node) => node.closest('[role="dialog"]') !== null,
      }}
    >
      <RunOnGsapClock />
      <PauseWhenLocked />
      {children}
    </ReactLenis>
  )
}

/**
 * One frame loop for both libraries: GSAP's ticker steps Lenis, and every
 * Lenis scroll updates ScrollTrigger. With two separate loops the pinned
 * statement would measure a scroll position a frame behind the one on
 * screen, and jitter. Lag smoothing is off while this runs, so a slow frame
 * never makes the scroll jump to catch up.
 */
function RunOnGsapClock() {
  const lenis = useLenis()

  useEffect(() => {
    if (!lenis) return
    const unsubscribe = lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      unsubscribe()
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33)
    }
  }, [lenis])

  return null
}

/**
 * Lenis drives the scroll position from script, which an `overflow: hidden`
 * lock does not stop, so the page would keep moving behind an open menu or
 * cart. This pauses it whenever something locks the page: the menu sets
 * overflow on <body>, Base UI's dialogs mark <html> and set it there. Only
 * inline styles are read, because Lenis's own stopped state is a class.
 */
function PauseWhenLocked() {
  const lenis = useLenis()

  useEffect(() => {
    if (!lenis) return
    const html = document.documentElement
    const body = document.body
    const shut = (value: string) => value === 'hidden' || value === 'clip'

    const sync = () => {
      const locked =
        html.hasAttribute('data-base-ui-scroll-locked') ||
        [html.style, body.style].some((s) => shut(s.overflow) || shut(s.overflowY))
      if (locked) lenis.stop()
      else lenis.start()
    }

    const observer = new MutationObserver(sync)
    observer.observe(html, { attributes: true, attributeFilter: ['style', 'data-base-ui-scroll-locked'] })
    observer.observe(body, { attributes: true, attributeFilter: ['style'] })
    return () => observer.disconnect()
  }, [lenis])

  return null
}
