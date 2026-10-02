'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { HeroSlide } from '@/lib/copy'

interface HeroSliderProps {
  slides: HeroSlide[]
  /** Milliseconds each panel holds before the next one arrives. */
  interval?: number
}

/** The band she has not chosen a colour for yet. */
const FALLBACK_ACCENT = '#8A9A6B'

const MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/**
 * Subscribes to the setting rather than sampling it.
 *
 * Reading it inside an effect and calling setState trips
 * react-hooks/set-state-in-effect, and would also miss anyone who changes the
 * preference while the page is open. The third argument is the server
 * snapshot: there is no matchMedia while rendering on the server, and
 * assuming "not reduced" there matches what the browser then confirms for
 * most visitors, so the markup does not flip on hydration.
 */
function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(MOTION_QUERY)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => window.matchMedia(MOTION_QUERY).matches,
    () => false
  )
}

/**
 * The front page hero: a photograph on the left, a coloured band beside it,
 * cycling on its own.
 *
 * The band's colour belongs to the slide, not the site, because the frames
 * show the same composition in sage, burnt orange, tan and blue.
 *
 * Every panel stays mounted and is cross-faded. Swapping the rendered slide
 * would make the browser fetch each photograph at the moment it is needed,
 * so the first cycle would show an empty band while it loaded. Opacity also
 * means the transition costs no layout.
 */
export function HeroSlider({ slides, interval = 6000 }: HeroSliderProps) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = slides.length

  const still = usePrefersReducedMotion()

  useEffect(() => {
    if (count < 2 || paused || still) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), interval)
    return () => window.clearInterval(id)
  }, [count, paused, still, interval])

  if (count === 0) return null

  const active = slides[index]

  return (
    <section
      className="relative grid grid-cols-1 lg:grid-cols-[minmax(0,34%)_1fr] min-h-[72dvh] lg:min-h-[78dvh] overflow-hidden"
      // Pausing on hover and on focus keeps the panel still while someone is
      // reading it or tabbing through its link.
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      {/* Photograph */}
      <div className="relative min-h-[34dvh] lg:min-h-0 bg-[#D9D9D9]">
        {slides.map((slide, i) =>
          slide.image ? (
            <Image
              key={`${slide.image}-${i}`}
              src={slide.image}
              alt=""
              fill
              priority={i === 0}
              sizes="(max-width: 1024px) 100vw, 34vw"
              className={`object-cover transition-opacity duration-700 ease-out motion-reduce:transition-none ${
                i === index ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : null
        )}
      </div>

      {/* Band */}
      <div className="relative">
        {slides.map((slide, i) => (
          <div
            key={i}
            aria-hidden={i !== index}
            className={`absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${
              i === index ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ backgroundColor: slide.accent || FALLBACK_ACCENT }}
          />
        ))}

        <div className="relative h-full flex flex-col justify-between p-6 sm:p-10 lg:pt-28">
          {/* Copy. Set wide and small, the way the frames label things. */}
          <div className="max-w-[46ch]">
            {active.eyebrow && (
              <p className="text-[11px] leading-[1.6] tracking-[0.18em] uppercase text-white/90">
                {active.eyebrow}
              </p>
            )}
            {active.body && (
              <p className="mt-3 text-[11px] leading-[1.6] tracking-[0.18em] uppercase text-white/90">
                {active.body}
              </p>
            )}
          </div>

          <div className="flex items-end justify-between gap-6">
            {active.ctaLabel && active.ctaHref ? (
              <Link
                href={active.ctaHref}
                className="group inline-flex items-center gap-1.5 text-[11px] tracking-[0.18em] uppercase text-white transition-[opacity,scale] duration-150 hover:opacity-80 active:scale-[0.96]"
              >
                {active.ctaLabel}
                <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden />
              </Link>
            ) : (
              <span />
            )}

            {/* The real mark, not a reconstruction. This was a dashed div
                with the words set inside it, which is a drawing of the logo
                rather than the logo: wrong dash rhythm, wrong letterforms,
                and it would drift from the brand the moment the mark was
                revised. */}
            <Image
              src="/brand/jafui-mark-white.png"
              alt=""
              aria-hidden
              width={609}
              height={604}
              className="hidden sm:block w-[86px] h-auto select-none"
            />
          </div>
        </div>

        {/* Which panel you are on, and a way to pick one. */}
        {count > 1 && (
          <div className="absolute top-6 right-6 sm:top-10 sm:right-10 flex gap-2.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                aria-label={`Painel ${i + 1} de ${count}`}
                aria-current={i === index}
                className={`w-2.5 h-2.5 rounded-full transition-[background-color,scale] duration-150 active:scale-[0.9] ${
                  i === index ? 'bg-white' : 'bg-white/45 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
