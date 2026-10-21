'use client'

import { useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { gsap, useGSAP } from '@/lib/gsap'
import { HomeAsset } from './HomeAsset'

interface Piece {
  file: string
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
}

/**
 * The collage, in the plan's starting positions. Tune these against the
 * approved hero mockup (design-reference/hero-collage.png) once it exists.
 */
const PIECES: Piece[] = [
  { file: 'scrap-rust.webp', color: 'var(--color-jf-rust)', ratio: '4 / 3', width: 800, height: 600, depth: 0.6, rot: -7, x: '46%', y: '14%', w: '15%', mx: '2%', my: '6%', mw: '32%' },
  { file: 'product-cintura.webp', color: 'var(--color-jf-linen)', ratio: '1 / 1', width: 1000, height: 1000, depth: 1, rot: 4, x: '57%', y: '30%', w: '18%', mx: '30%', my: '26%', mw: '38%' },
  { file: 'scrap-olive.webp', color: 'var(--color-jf-olive)', ratio: '5 / 4', width: 800, height: 640, depth: 0.4, rot: 9, x: '73%', y: '12%', w: '13%', mx: '68%', my: '4%', mw: '28%' },
  { file: 'scrap-ochre.webp', color: 'var(--color-jf-ochre)', ratio: '4 / 3', width: 800, height: 600, depth: 0.8, rot: -4, x: '72%', y: '52%', w: '16%', mx: '0%', my: '0%', mw: '0%', wideOnly: true },
  { file: 'product-tiracolo.webp', color: 'var(--color-jf-linen)', ratio: '3 / 4', width: 750, height: 1000, depth: 0.9, rot: 6, x: '84%', y: '34%', w: '15%', mx: '64%', my: '44%', mw: '30%' },
  { file: 'label.webp', color: 'var(--color-jf-label)', ratio: '2 / 1', width: 400, height: 200, depth: 1.2, rot: -12, x: '50%', y: '60%', w: '5%', mx: '0%', my: '0%', mw: '0%', wideOnly: true },
]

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
 * On load the headline rises line by line out of its own clips. The collage
 * waits until its images have arrived (or failed into their colour blocks),
 * so nothing appears on its own at a random moment, then the pieces fade in
 * one after another, settling a few degrees into their resting angle; the
 * logo comes last, then the short line and the link. Every hidden state
 * starts in CSS (globals.css, "hero entrance"), so the server-rendered page
 * never flashes the finished hero before the entrance runs.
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
}: {
  title: string
  /** The lines under the headline, one per entry (Textos: the two "Frase" lines). */
  sub: string[]
  cta: string
}) {
  const root = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.jf-line',
          { y: 0, yPercent: 105 },
          { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.1, delay: 0.15 }
        )
        // The subtext and the link sit under the headline, so they follow it
        // in rather than waiting on the collage.
        gsap.fromTo(
          '[data-hero-fade]',
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 1.2, ease: 'power2.out', stagger: 0.12, delay: 0.75 }
        )

        let live = true
        let intro: gsap.core.Timeline | undefined
        const images = gsap.utils.toArray<HTMLImageElement>('.jf-collage img')
        const ready = Promise.all(images.map(settled))
        const timeout = new Promise((resolve) => setTimeout(resolve, MAX_WAIT))

        Promise.race([ready, timeout]).then(() => {
          if (!live) return
          intro = gsap
            .timeline({ delay: 0.2 })
            .fromTo(
              '[data-piece] .jf-piece-inner',
              { opacity: 0, y: -24, rotation: (_: number, el: HTMLElement) => Number(el.dataset.rot) + 6 },
              {
                opacity: 1,
                y: 0,
                rotation: (_: number, el: HTMLElement) => Number(el.dataset.rot),
                duration: 1.6,
                ease: 'power3.out',
                stagger: 0.14,
              }
            )
            .fromTo(
              '[data-logo] .jf-piece-inner',
              { opacity: 0, y: 14 },
              { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out' },
              '-=1.1'
            )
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
    <section ref={root} data-hero className="relative flex flex-col overflow-hidden lg:min-h-svh">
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
            // tight line height, so accents and descenders are not cut.
            <span key={i} className="block overflow-hidden py-[0.08em] -my-[0.08em]">
              <span className="jf-line block">{line}</span>
            </span>
          ))}
        </h1>

        {/* Right under the headline: the lines that sat under the mark on
            the old green opening, set the same way (small, uppercase, wide),
            then the way into the shop. */}
        {sub.some(Boolean) && (
          <p
            data-hero-fade
            className="mt-8 sm:mt-10 text-[10px] sm:text-[11px] lg:text-[12px] leading-[1.8] tracking-[0.16em] uppercase text-jf-ink"
          >
            {sub.filter(Boolean).map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </p>
        )}
        <Link
          data-hero-fade
          href="/products"
          className="mt-6 inline-block text-[14px] text-jf-ink underline decoration-1 underline-offset-[6px] transition-[color,scale] duration-150 hover:text-jf-ink-soft active:scale-[0.96]"
        >
          {cta}
        </Link>
      </div>

      <div
        aria-hidden
        className="jf-collage relative z-0 h-[min(100vw,560px)] sm:h-[min(72vw,520px)] lg:absolute lg:inset-0 lg:h-auto"
      >
        {PIECES.map((p) => (
          <div
            key={p.file}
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
                src={`/home/${p.file}`}
                color={p.color}
                ratio={p.ratio}
                width={p.width}
                height={p.height}
                loading="eager"
                sizes="(max-width: 1024px) 40vw, 18vw"
                className="jf-shadow"
              />
            </div>
          </div>
        ))}

        {/* The mark on a sand tile: upright always, and left out of the
            scroll-away and (later) the cursor parallax, so it always reads
            cleanly. */}
        <div
          data-logo
          className="jf-piece"
          style={{ '--x': '58%', '--y': '62%', '--w': '12.5%', '--mx': '6%', '--my': '58%', '--mw': '26%' } as React.CSSProperties}
        >
          <div className="jf-piece-inner">
            <div className="jf-shadow aspect-square bg-jf-sand p-[16%]">
              <Image
                src="/brand/jafui-mark-black.png"
                alt=""
                width={609}
                height={604}
                sizes="180px"
                className="w-full h-auto"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
