'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { ArrowDown } from 'lucide-react'
import { gsap, useGSAP } from '@/lib/gsap'
import { HomeAsset } from './HomeAsset'
import { ShopButton } from '@/components/ui/ShopButton'

interface Piece {
  /** Its place in the backoffice's list (lib/home-photos.ts, HERO_PIECES). */
  id: string
  color: string
  /** The stand-in's proportions until the real cutout is there. */
  ratio: string
  width: number
  height: number
  /** How far the piece sinks as the hero scrolls away (and, later, how far it follows the cursor). */
  depth: number
  /** Resting rotation, in degrees. */
  rot: number
  /** From lg, as % of the hero: left, top, width. */
  x: string
  y: string
  w: string
  /** Below lg, as % of the collage's own box under the headline. */
  mx: string
  my: string
  mw: string
  /** Left out of the smaller collage below lg. */
  wideOnly?: boolean
  /** Carries the woven label on its corner (Label). */
  label?: boolean
}

/**
 * The collage, in the plan's starting positions. Tune these against the
 * approved hero mockup (design-reference/hero-collage.png) once it exists.
 */
const PIECES: Piece[] = [
  { id: 'rust', color: 'var(--color-jf-rust)', ratio: '4 / 3', width: 800, height: 600, depth: 0.6, rot: -7, x: '46%', y: '14%', w: '15%', mx: '2%', my: '6%', mw: '32%' },
  { id: 'cintura', color: 'var(--color-jf-linen)', ratio: '1 / 1', width: 1000, height: 1000, depth: 1, rot: 4, x: '57%', y: '30%', w: '18%', mx: '30%', my: '26%', mw: '38%', label: true },
  { id: 'olive', color: 'var(--color-jf-olive)', ratio: '5 / 4', width: 800, height: 640, depth: 0.4, rot: 9, x: '71%', y: '11%', w: '13%', mx: '68%', my: '4%', mw: '28%' },
  { id: 'ochre', color: 'var(--color-jf-ochre)', ratio: '4 / 3', width: 800, height: 600, depth: 0.8, rot: -4, x: '70%', y: '52%', w: '15%', mx: '0%', my: '0%', mw: '0%', wideOnly: true },
  // Its right edge, rotation included, stays inside the page's right margin
  // (the line the header's glyphs end on) rather than running off the window.
  { id: 'tiracolo', color: 'var(--color-jf-linen)', ratio: '3 / 4', width: 750, height: 1000, depth: 0.9, rot: 6, x: '80%', y: '33%', w: '14%', mx: '64%', my: '44%', mw: '30%' },
]

/**
 * The mark as a woven label, the way it is sewn onto every piece: black,
 * the mark in white, a little askew across the corner of the bag that
 * carries it. Placed inside that bag's box, so it sits on the same corner
 * whatever the window's shape and sinks with the bag as the hero scrolls
 * away. It lands after the pieces.
 */
const LABEL_ROT = -6

function Label() {
  return (
    <div data-label className="absolute -left-[12%] -bottom-[10%] w-[36%]">
      <div
        className="jf-piece-inner"
        data-rot={LABEL_ROT}
        style={{ '--rot': `${LABEL_ROT}deg` } as React.CSSProperties}
      >
        <div className="jf-shadow aspect-square bg-jf-label p-[14%]">
          <Image
            src="/brand/jafui-mark-white.png"
            alt=""
            width={609}
            height={604}
            sizes="100px"
            className="w-full h-auto"
          />
        </div>
      </div>
    </div>
  )
}

/** Ascenders and descenders are thin strokes; they count for this much of a full line's weight. */
const STROKE_WEIGHT = 0.5

/**
 * Optical corrections for the headline, measured from the font itself so
 * they hold for whatever title is typed in Textos.
 *
 * - Left: each line moves left by its first letter's side bearing, so the
 *   ink (not the letter's box) starts on the column edge the logo and the
 *   lines below start on. At 170px the "h" of "história" otherwise starts
 *   about 10px in.
 * - Top: the line height is even, but the space the eye reads between lines
 *   is not. A line of short letters ("com") leaves a hole above it that a
 *   line with ascenders or accents ("história") fills. Each gap is measured
 *   from the ink, the thin strokes counting half, and every gap is set to
 *   their average.
 *
 * Both are in em, so they scale with the type.
 */
function opticalLines(heading: HTMLElement) {
  const wraps = Array.from(heading.querySelectorAll<HTMLElement>('[data-line]'))
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx || wraps.length === 0) return

  const style = getComputedStyle(heading)
  const size = 1000
  ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`
  const measure = (text: string) => {
    const m = ctx.measureText(text)
    return {
      bearing: m.actualBoundingBoxLeft / size,
      ascent: m.actualBoundingBoxAscent / size,
      descent: m.actualBoundingBoxDescent / size,
    }
  }

  const xHeight = measure('x').ascent
  const leading = parseFloat(style.lineHeight) / parseFloat(style.fontSize)
  const lines = wraps.map((w) => measure(w.textContent ?? ''))
  const top = (l: (typeof lines)[number]) => xHeight + STROKE_WEIGHT * Math.max(0, l.ascent - xHeight)
  const bottom = (l: (typeof lines)[number]) => STROKE_WEIGHT * l.descent

  const gaps = lines.slice(1).map((l, i) => leading - bottom(lines[i]) - top(l))
  const even = gaps.reduce((sum, g) => sum + g, 0) / (gaps.length || 1)

  wraps.forEach((w, i) => {
    w.style.setProperty('--jf-nudge-x', `${lines[i].bearing}em`)
    w.style.setProperty('--jf-nudge-y', i === 0 ? '0em' : `${even - gaps[i - 1]}em`)
  })
}

/** Resolves once an image has loaded or failed, whichever comes first. */
function settled(img: HTMLImageElement) {
  if (img.complete) return Promise.resolve()
  return new Promise<void>((resolve) => {
    img.addEventListener('load', () => resolve(), { once: true })
    img.addEventListener('error', () => resolve(), { once: true })
  })
}

/**
 * The longest the collage waits for its images before coming in anyway, so
 * a slow photograph can never hold the page empty.
 */
const MAX_WAIT = 1500

/**
 * The front page hero: the headline on three lines at the left, the
 * atelier collage of scraps and cutouts to the right, a short line and the
 * way into the shop along the foot.
 *
 * On load the headline rises line by line out of its own clips, then the
 * short line and the link fade up: in CSS, from the first paint, so the
 * opening never waits on this script to show anything (globals.css, "hero
 * entrance"). The collage waits until its images have arrived (or failed
 * into their colour blocks), so nothing appears on its own at a random
 * moment, then the pieces fade in one after another, settling a few degrees
 * into their resting angle; the logo comes last. Its hidden state starts in
 * CSS too, so the server-rendered page never flashes the finished collage
 * before the entrance runs.
 *
 * From lg, scrolling away sinks the pieces by their depth and fades them a
 * little while the headline drifts up: the collage reads as lying deeper
 * than the type.
 *
 * Each piece is two boxes: the outer one is placed and moved by the scroll,
 * the inner one carries the rotation and the entrance, so the two motions
 * never fight over the same properties.
 */
export function HomeHero({
  title,
  sub,
  cta,
  scrollLabel,
  photos = {},
}: {
  title: string
  /** The lines under the headline, one per entry (Textos: the two "Frase" lines). */
  sub: string[]
  cta: string
  /** The scroll arrow's name for screen readers. */
  scrollLabel: string
  /** The collage's photographs by piece id; a piece without one is its colour block. */
  photos?: Record<string, string>
}) {
  const root = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  // Once the face has loaded, since the corrections are measured from it.
  // The lines are still below their clips then, so they rise already in place.
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => {
      if (live && heading.current) opticalLines(heading.current)
    })
    return () => {
      live = false
    }
  }, [title])

  /** On to the statement. */
  function scrollOn() {
    const next = root.current?.nextElementSibling
    if (!(next instanceof HTMLElement)) return
    next.scrollIntoView({ behavior: 'smooth' })
  }

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The headline, the short line and the link come in by CSS from the
        // first paint (globals.css, "hero entrance"), so the opening is never
        // an empty screen while this script loads. Only the collage is
        // played from here, once its photographs are in.
        let live = true
        let intro: gsap.core.Timeline | undefined
        const images = gsap.utils.toArray<HTMLImageElement>('.jf-collage img')
        const ready = Promise.all(images.map(settled))
        const timeout = new Promise((resolve) => setTimeout(resolve, MAX_WAIT))

        Promise.race([ready, timeout]).then(() => {
          if (!live) return
          const from = { opacity: 0, y: -24, rotation: (_: number, el: HTMLElement) => Number(el.dataset.rot) + 6 }
          const to = {
            opacity: 1,
            y: 0,
            rotation: (_: number, el: HTMLElement) => Number(el.dataset.rot),
            duration: 1.6,
            ease: 'power3.out',
          }
          intro = gsap
            .timeline({ delay: 0.2 })
            .fromTo('[data-piece] > .jf-piece-inner', from, { ...to, stagger: 0.14 })
            .fromTo('[data-label] .jf-piece-inner', from, to, '-=1.1')
        })

        return () => {
          live = false
          intro?.kill()
        }
      })

      mm.add('(min-width: 64rem) and (prefers-reduced-motion: no-preference)', () => {
        const away = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
        gsap.utils.toArray<HTMLElement>('[data-piece]').forEach((piece) => {
          gsap.to(piece, { y: 120 * Number(piece.dataset.depth), opacity: 0.4, ease: 'none', scrollTrigger: away })
        })
        gsap.to(heading.current, { yPercent: -8, ease: 'none', scrollTrigger: away })
      })
    },
    { scope: root }
  )

  return (
    <section ref={root} data-hero className="relative flex flex-col overflow-hidden lg:min-h-[calc(100svh-var(--jf-bar,0px))]">
      {/* Without JavaScript the entrance never runs, so its hidden starting
          states must not apply. */}
      <noscript
        dangerouslySetInnerHTML={{
          __html:
            '<style>[data-hero] .jf-line{transform:none!important}[data-hero] .jf-piece-inner,[data-hero] [data-hero-fade]{opacity:1!important}</style>',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 sm:px-10 pt-[max(12vh,7rem)]">
        <h1 ref={heading} className="text-[clamp(56px,12vw,200px)] leading-[0.92] tracking-[-0.035em] font-medium">
          {title.split('\n').map((line, i) => (
            // Each line in its own clip, so it rises out of nothing. The
            // padding and matching negative margin widen the clip past the
            // tight line height, so accents and descenders are not cut: more
            // below, where a y or a g hangs (the English "a Story." lost the
            // tail of its y at 0.08em). The entrance starts each line below
            // that (globals.css, jf-line-in). The nudges are the optical
            // corrections (opticalLines).
            <span
              key={i}
              data-line
              className="block overflow-hidden pt-[0.08em] pb-[0.28em] mb-[-0.28em] mt-[calc(var(--jf-nudge-y,0em)_-_0.08em)] ml-[var(--jf-nudge-x,0em)]"
            >
              <span className="jf-line block" style={{ '--jf-i': i } as React.CSSProperties}>
                {line}
              </span>
            </span>
          ))}
        </h1>

        {/* Right under the headline: the lines that sat under the mark on
            the old green opening, set the same way (uppercase, wide), then
            the way into the shop. */}
        {sub.some(Boolean) && (
          <p
            data-hero-fade
            style={{ '--jf-i': 0 } as React.CSSProperties}
            className="mt-8 sm:mt-10 text-[12px] sm:text-[13px] lg:text-[14px] leading-[1.55] tracking-[0.14em] uppercase font-medium text-jf-ink"
          >
            {sub.filter(Boolean).map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </p>
        )}
        <ShopButton data-hero-fade style={{ '--jf-i': 1 } as React.CSSProperties} className="mt-8">
          {cta}
        </ShopButton>
      </div>

      {/* The hero fills the screen from lg, and nothing below it shows, so
          the arrow says there is more. Below lg the collage already runs
          off the bottom of the screen and says it. */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 sm:px-10 mt-auto pt-10 pb-8 max-lg:hidden">
        <button
          type="button"
          data-hero-fade
          style={{ '--jf-i': 2 } as React.CSSProperties}
          onClick={scrollOn}
          aria-label={scrollLabel}
          className="flex size-11 items-center justify-center rounded-full border border-jf-ink/35 text-jf-ink transition-[border-color,scale] duration-150 hover:border-jf-ink active:scale-[0.96]"
        >
          <ArrowDown size={17} strokeWidth={1.5} className="jf-nudge" />
        </button>
      </div>

      {/* From lg the collage covers the hero, but only as wide as the page's
          column (1440), so on a wider window its pieces keep the same place
          beside the type and inside the right margin. */}
      <div
        aria-hidden
        className="jf-collage relative z-0 h-[min(100vw,560px)] sm:h-[min(72vw,520px)] lg:absolute lg:inset-0 lg:mx-auto lg:max-w-[1440px] lg:h-auto"
      >
        {PIECES.map((p) => (
          <div
            key={p.id}
            data-piece
            data-depth={p.depth}
            className={`jf-piece ${p.wideOnly ? 'max-lg:hidden' : ''}`}
            style={
              {
                '--x': p.x,
                '--y': p.y,
                '--w': p.w,
                '--mx': p.mx,
                '--my': p.my,
                '--mw': p.mw,
                '--rot': `${p.rot}deg`,
              } as React.CSSProperties
            }
          >
            <div className="jf-piece-inner" data-rot={p.rot}>
              <HomeAsset
                src={photos[p.id] ?? null}
                color={p.color}
                ratio={p.ratio}
                width={p.width}
                height={p.height}
                loading="eager"
                sizes="(max-width: 1024px) 40vw, 18vw"
                className="jf-shadow"
              />
            </div>
            {p.label && <Label />}
          </div>
        ))}
      </div>
    </section>
  )
}
