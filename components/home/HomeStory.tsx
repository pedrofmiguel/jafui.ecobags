'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useLenis } from 'lenis/react'
import Snap from 'lenis/snap'
import type { HomeStatement } from '@/lib/i18n/dictionaries'

/**
 * Scroll each stop holds the frame for: the logo, then every statement. A
 * full screen each, as integratedbio.com gives its statements: the slowness
 * is the point.
 */
const HOLD = '100svh'

/** Moving the page is movement on screen, so the snap eases in and out. */
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

const pad = (n: number) => String(n).padStart(2, '0')

/** The hero's two small lines: small, wide and uppercase, as the frames set labels. */
const HERO_LINE = 'text-[10px] sm:text-[11px] lg:text-[12px] leading-[1.8] tracking-[0.16em] uppercase text-white'

/**
 * The front page's opening: one green frame that holds while the page
 * scrolls. It starts as the hero, the JÁ FUI mark alone on the green (frame
 * 3), then the statements take turns in it, the counter rolling as they go
 * and a segmented bar across the top filling with the scroll. After the last
 * one the frame lets go and the page carries on. Nothing in it ever scrolls
 * past: each stop fades into the next on the same green.
 *
 * How it holds: a tall track with the frame stuck to the top of the screen
 * inside it. One marker per stop spans that stop's stretch of the track;
 * whichever crosses the middle of the screen is the stop showing. The swap
 * is a timed transition rather than tied to the scroll position, so stopping
 * halfway never leaves two things half-faded over each other. Timings live
 * in globals.css under "Front page story".
 *
 * On a mouse or trackpad the markers are also snap points, through Lenis,
 * so the page settles on a stop when the wheel stops near one. Touch keeps
 * its own momentum and does not snap.
 *
 * With reduced motion nothing holds or moves: the mark fills the first
 * screen and the statements are listed under it, each with its own counter.
 */
export function HomeStory({
  tag,
  tagline = [],
  statements,
}: {
  /** The small line above the mark, repeated beside each statement's counter. */
  tag?: string
  /** The lines under the mark, one per entry. */
  tagline?: string[]
  statements: HomeStatement[]
}) {
  const track = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  // Stop 0 is the mark; statement i is stop i + 1.
  const [active, setActive] = useState(0)
  // Nothing plays until the frame is mostly on screen.
  const [shown, setShown] = useState(false)
  const lenis = useLenis()
  const count = statements.length
  const stops = count + 1

  useEffect(() => {
    const node = track.current
    const stage = frame.current
    if (!node || !stage) return

    const marks = new IntersectionObserver(
      (records) => {
        for (const r of records) {
          if (r.isIntersecting) setActive(Number((r.target as HTMLElement).dataset.mark))
        }
      },
      // A line across the middle of the screen.
      { rootMargin: '-50% 0px -50% 0px' }
    )
    node.querySelectorAll('[data-mark]').forEach((m) => marks.observe(m))

    const arrival = new IntersectionObserver(
      (records) => {
        if (records[0]?.isIntersecting) {
          setShown(true)
          arrival.disconnect()
        }
      },
      { threshold: 0.45 }
    )
    arrival.observe(stage)

    return () => {
      marks.disconnect()
      arrival.disconnect()
    }
  }, [stops])

  // Where the reader is in the hold, painted on every scroll frame straight
  // onto the segments rather than through state. While the frame holds it is
  // the one thing that moves under a scroll, which is how the reader can
  // tell their scroll is doing something. Segment i fills on the way from
  // stop i to stop i + 1, so arriving at statement n completes the nth.
  const segments = useRef<(HTMLSpanElement | null)[]>([])
  const paint = useCallback(() => {
    const node = track.current
    if (!node) return
    const { top, height } = node.getBoundingClientRect()
    const range = height - window.innerHeight
    const progress = range > 0 ? Math.min(Math.max(-top / range, 0), 1) : 0
    segments.current.forEach((segment, i) => {
      if (segment) segment.style.transform = `scaleX(${Math.min(Math.max(progress * count - i, 0), 1)})`
    })
  }, [count])
  useLenis(paint, [paint])
  // Once on mount too, for a reload that lands partway through.
  useEffect(paint, [paint])

  useEffect(() => {
    const node = track.current
    if (!lenis || !node) return
    if (!window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return

    // Proximity: it settles only when the wheel stops near a point, so the
    // rest of the page scrolls freely. The first marker is the top of the
    // page. The release point at the track's end means a short scroll past
    // the last statement carries on down instead of being pulled back in.
    const snap = new Snap(lenis, {
      type: 'proximity',
      distanceThreshold: '35%',
      duration: 1.4,
      easing: easeInOutCubic,
      debounce: 300,
    })
    snap.addElements(Array.from(node.querySelectorAll<HTMLElement>('[data-mark], [data-release]')), {
      align: 'start',
    })
    return () => snap.destroy()
  }, [lenis, stops])

  const state = (stop: number) => (stop === active ? 'active' : stop < active ? 'before' : 'after')
  // The counter, its tag and the progress bar belong to the statements, so
  // they wait out the mark.
  const chrome = active === 0 ? 'idle' : 'active'

  return (
    <section
      ref={track}
      data-shown={shown}
      // Turns the site header white while this green passes behind it.
      data-header="light"
      className="story relative bg-[#677D36] text-white motion-safe:h-[calc(100svh_+_(var(--count)_-_1)*var(--hold))]"
      style={{ '--count': stops, '--hold': HOLD } as React.CSSProperties}
    >
      {Array.from({ length: stops }, (_, i) => (
        <div
          key={i}
          aria-hidden
          data-mark={i}
          className="hidden motion-safe:block absolute inset-x-0 pointer-events-none"
          style={{ top: `calc(${i} * var(--hold))`, height: 'var(--hold)' }}
        />
      ))}
      <div aria-hidden data-release className="hidden motion-safe:block absolute inset-x-0 top-full h-px pointer-events-none" />

      <div
        ref={frame}
        className="relative flex flex-col motion-safe:sticky motion-safe:top-0 motion-safe:h-svh motion-safe:overflow-hidden"
      >
        {/* Progress through the statements: one segment per statement,
            filled by `paint` above. It sits just under the header's logo and
            icons, on the content's edges, and arrives with the first
            statement, like the counter: the hero stays the mark and its two
            lines alone. The first segment is already full by then. */}
        <div
          aria-hidden
          data-state={chrome}
          className="story-chrome hidden motion-safe:block absolute inset-x-0 top-20 sm:top-24 z-10 pointer-events-none"
        >
          <div className="mx-auto max-w-[1440px] px-6 sm:px-10 flex gap-1.5">
            {statements.map((_, i) => (
              <span key={i} className="relative flex-1 h-0.5 bg-white/25 overflow-hidden">
                <span
                  ref={(el) => {
                    segments.current[i] = el
                  }}
                  className="absolute inset-0 bg-white origin-left"
                  // A transform, not Tailwind's scale-x-0: that sets the
                  // separate `scale` property, which would multiply with
                  // the transform `paint` writes and hold it at zero.
                  style={{ transform: 'scaleX(0)' }}
                />
              </span>
            ))}
          </div>
        </div>

        {/* The hero: the mark centred on the green, the tag line above it
            and the tagline below, set small and wide as the frames set
            labels. The mark is the page's one heading, named by its alt
            text. While the frame holds this sits over the whole frame and
            fades out as the first statement comes in; without motion it is
            the first screen. */}
        <div
          data-state={state(0)}
          className="story-intro flex flex-col items-center justify-center text-center px-6 min-h-svh motion-safe:min-h-0 motion-safe:absolute motion-safe:inset-0 pointer-events-none"
        >
          {tag && <p className={HERO_LINE}>{tag}</p>}
          <h1 className="my-[clamp(1.25rem,3vw,2.75rem)]">
            <Image
              src="/brand/jafui-mark-white.png"
              alt="Já Fui"
              width={609}
              height={604}
              priority
              className="w-[clamp(132px,16vw,260px)] h-auto select-none"
            />
          </h1>
          {tagline.some(Boolean) && (
            <p className={`${HERO_LINE} whitespace-pre-line`}>
              {tagline.filter(Boolean).map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </p>
          )}
        </div>

        {/* While the frame holds there is one row on wide screens and two on
            narrow ones (counter, then statement), and the statement sits in
            the middle of whatever height is left, so it fills the frame
            rather than hanging from the top. */}
        <div className="relative flex-1 min-h-0 mx-auto w-full max-w-[1440px] px-6 sm:px-10 pt-28 sm:pt-32 pb-16 sm:pb-20 grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-10 content-start motion-safe:content-stretch motion-safe:grid-rows-[auto_minmax(0,1fr)] md:motion-safe:grid-rows-1">
          {/* The counter stays put while the frame holds; only its number
              rolls. Screen readers get every statement in order instead, so
              it is hidden from them. */}
          <div aria-hidden data-state={chrome} className="story-chrome hidden motion-safe:block md:col-span-5">
            <Counter count={count} state={(i) => state(i + 1)} />
            {tag && <Tag text={tag} />}
          </div>

          <div className="grid gap-y-24 md:col-span-7 md:col-start-6 motion-safe:self-center">
            {statements.map((s, i) => (
              <div key={i} data-state={state(i + 1)} className="story-swap motion-safe:[grid-area:1/1]">
                {/* Without motion each statement carries its own counter, as
                    the frames do when they are laid out one under another. */}
                <div aria-hidden className="motion-safe:hidden mb-8">
                  <span className="inline-flex rounded-full border border-white/80 px-3 py-1 text-[14px] sm:text-[15px] leading-none tabular-nums">
                    {pad(i + 1)} / {pad(count)}
                  </span>
                  {tag && <Tag text={tag} />}
                </div>
                <Statement statement={s} />
                {s.stat && (
                  <p className="motion-safe:hidden mt-10 text-[clamp(5rem,20vw,12rem)] leading-[0.8] tracking-[-0.05em] tabular-nums">
                    {s.stat}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* The figure sits in the frame's lower left and arrives after its
              statement. Capped by width and height both, so on any screen it
              stays clear of the centred statement beside it. */}
          {statements.map((s, i) =>
            s.stat ? (
              <p
                key={i}
                aria-hidden
                data-state={state(i + 1)}
                className="story-stat hidden motion-safe:block absolute left-6 sm:left-10 bottom-14 sm:bottom-16 text-[min(18vw,26svh)] leading-[0.8] tracking-[-0.05em] tabular-nums"
              >
                {s.stat}
              </p>
            ) : null
          )}
        </div>

      </div>
    </section>
  )
}

function Tag({ text }: { text: string }) {
  return <p className="mt-3 text-[10px] sm:text-[11px] leading-[1.6] tracking-[0.14em] uppercase text-white/85">{text}</p>
}

/** "01 / 03" in an outlined pill. The current number rolls rather than cuts. */
function Counter({ count, state }: { count: number; state: (i: number) => string }) {
  return (
    <span className="inline-flex items-center gap-[0.4em] rounded-full border border-white/80 px-3 py-1 text-[14px] sm:text-[15px] leading-none tabular-nums">
      <span className="inline-grid overflow-hidden">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} data-state={state(i)} className="story-digit [grid-area:1/1]">
            {pad(i + 1)}
          </span>
        ))}
      </span>
      <span>/</span>
      <span>{pad(count)}</span>
    </span>
  )
}

/** Heading, then lead, then the body's lines, each on its own line. */
function Statement({ statement }: { statement: HomeStatement }) {
  const lines = [
    ...(statement.title ? [statement.title, ''] : []),
    ...(statement.lead ? [statement.lead] : []),
    ...statement.body.split('\n'),
  ]

  return (
    <p className="text-[clamp(1.6rem,3.4vw,3.25rem)] leading-[1.12] tracking-[-0.02em] max-w-[30ch]">
      {lines.map((line, l) =>
        line.trim() ? (
          <span key={l} className="block">
            {line.trim()}
          </span>
        ) : (
          // The blank line between a heading and its statement.
          <span key={l} aria-hidden className="block h-[1.12em]" />
        )
      )}
    </p>
  )
}
