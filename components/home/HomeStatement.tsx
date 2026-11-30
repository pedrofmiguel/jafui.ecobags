'use client'

import { Fragment, useEffect, useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { ShopButton } from '@/components/ui/ShopButton'

/**
 * The drawings set inline in the sentence, each named for what it draws and
 * written after that word in the dictionary (client, 30 Nov 2026): [sofa]
 * the sofa in ochre, [lencol] the sheet in rust, [cortina] the curtains
 * drawn open in olive. Traced from her artwork, all on the same canvas, and
 * sized in em so they scale with the type.
 */
const ICONS: Record<string, { label: string; width: number; height: number; color: string; d: string }> = {
  cortina: {
    label: 'cortina',
    width: 2780,
    height: 1496,
    color: 'var(--color-jf-olive)',
    // Two panels with the window between them, wider at the foot.
    d: 'M0 0H1208L928 1496H0ZM1572 0H2780V1496H1852Z',
  },
  sofa: {
    label: 'sofá',
    width: 2780,
    height: 1484,
    color: 'var(--color-jf-ochre)',
    d: 'M404 1484L344 1477L287 1462L227 1436L179 1407L132 1368L93 1325L58 1274L30 1217L12 1161L2 1101L0 990L2 936L10 860L23 787L42 714L67 640L96 572L131 505L172 440L209 389L258 330L311 276L366 227L424 183L482 145L543 111L609 80L682 52L754 31L824 16L895 6L970 0L1810 0L1885 6L1956 16L2026 31L2098 52L2171 80L2237 111L2298 145L2356 183L2414 227L2469 276L2522 330L2571 389L2608 440L2649 505L2684 572L2713 640L2738 714L2757 787L2770 860L2778 936L2780 990L2778 1101L2768 1161L2750 1217L2722 1274L2687 1325L2648 1368L2601 1407L2553 1436L2493 1462L2436 1477L2376 1484Z',
  },
  lencol: { label: 'lençol', width: 2780, height: 1496, color: 'var(--color-jf-rust)', d: 'M0 0H2780V1496H0Z' },
}
/** The drawings' height, in em of the sentence's type. */
const ICON_HEIGHT = 0.84

/**
 * How big the sentence may get, as a share of the screen's height for all
 * of its lines together, and in px, so a short translation does not blow
 * up to fill the width and then run off the bottom.
 */
const MAX_HEIGHT_SHARE = 0.72
const MAX_SIZE = 240

/** `glued`: written straight after what comes before it, with no space between ("[cortina],"). */
type Token = ({ kind: 'word'; text: string; muted: boolean } | { kind: 'slot'; name: string }) & { glued?: boolean }

/**
 * Reads the statement as the dictionary writes it: `[name]` is a slot,
 * `{words}` are muted, everything else is words. Kept as one string per
 * language so the sentence can be translated without the code knowing its
 * grammar. A comma or full stop typed right after a slot stays against it,
 * as she wrote it, instead of standing a space away ("curtain ▮ ,"). A slot
 * with no drawing (the old [tua], in a text saved before 30 Nov 2026) is
 * left out, with its space.
 */
function tokenize(line: string): Token[] {
  return line
    .split(/(\[[a-z]+\]|\{[^}]+\})/)
    .filter((part) => part.trim())
    .flatMap<Token>((part) => {
      if (part.startsWith('[')) {
        const name = part.slice(1, -1)
        return ICONS[name] ? [{ kind: 'slot', name }] : []
      }
      const muted = part.startsWith('{')
      const text = muted ? part.slice(1, -1) : part
      return text
        .trim()
        .split(/\s+/)
        .map((word, i) => ({ kind: 'word', text: word, muted, glued: i === 0 && !muted && /^\S/.test(part) }))
    })
}

/**
 * "Já fui sofá [ ], lençol [ ] e cortina [ ]. Agora sou tua." with a drawing
 * in each slot, filling the section: the type is sized so the widest line
 * spans the full width, measured rather than guessed, so it fills in either
 * language and re-fits when the window changes or the font arrives.
 *
 * The page scrolls normally through it. When the section reaches the screen
 * the sentence fades in once, line by line with a slight rise, its slots
 * with it, then the link. With reduced motion it is simply there.
 *
 * The words stay real text, so a screen reader reads the sentence as it
 * is; the slots are decorative and hidden from it.
 */
export function HomeStatement({ text, cta }: { text: string; cta: string }) {
  const root = useRef<HTMLElement>(null)
  const sentence = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const p = sentence.current
    const box = p?.parentElement
    if (!p || !box) return

    const fit = () => {
      // Measure at a known size, then scale: the lines are max-content
      // wide, so their width is proportional to the font size.
      p.style.fontSize = '100px'
      const lines = Array.from(p.children) as HTMLElement[]
      const widest = Math.max(...lines.map((line) => line.offsetWidth))
      if (!widest) return
      const byWidth = (100 * box.clientWidth) / widest
      const byHeight = (window.innerHeight * MAX_HEIGHT_SHARE) / (lines.length * 1.02)
      p.style.fontSize = `${Math.min(byWidth, byHeight, MAX_SIZE)}px`
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    document.fonts?.ready.then(fit)
    return () => observer.disconnect()
  }, [text])

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ scrollTrigger: { trigger: root.current, start: 'top 70%', once: true } })
          .fromTo(
            '.jf-statement-line',
            { opacity: 0, y: 40 },
            { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', stagger: 0.18 }
          )
          .fromTo('[data-statement-link]', { opacity: 0 }, { opacity: 1, duration: 1, ease: 'power2.out' }, '-=0.6')
      })
    },
    { scope: root }
  )

  return (
    <section ref={root} data-statement className="overflow-hidden">
      {/* A full screen from sm up, where the sentence is sized to fill it.
          On a phone the sentence is only a few lines tall, so a full screen
          left a gap the height of the screen between it and the button. */}
      <div className="mx-auto w-full max-w-[1440px] px-6 sm:px-10 pt-16 sm:pt-24 pb-10 sm:pb-12 sm:min-h-svh flex flex-col">
        <div className="flex-1 flex items-center">
          <div className="w-full">
            <p
              ref={sentence}
              // The starting size before it is measured; the fit replaces it.
              className="text-[clamp(32px,10vw,170px)] leading-[1.02] tracking-[-0.035em] font-medium"
            >
              {text.split('\n').map((line, l) => (
                <span key={l} className="jf-statement-line block w-max whitespace-nowrap">
                  {tokenize(line).map((token, i) => (
                    <Fragment key={i}>
                      {i > 0 && !token.glued && ' '}
                      {token.kind === 'word' ? (
                        <span className={token.muted ? 'text-jf-ink-muted' : undefined}>{token.text}</span>
                      ) : (
                        <Slot name={token.name} />
                      )}
                    </Fragment>
                  ))}
                </span>
              ))}
            </p>
          </div>
        </div>

        <ShopButton data-statement-link className="mt-8 sm:mt-10 self-end">
          {cta}
        </ShopButton>
      </div>
    </section>
  )
}

function Slot({ name }: { name: string }) {
  const icon = ICONS[name]
  if (!icon) return null
  return (
    <svg
      aria-hidden
      data-slot={name}
      data-icon={icon.label}
      viewBox={`0 0 ${icon.width} ${icon.height}`}
      className="inline-block align-[-0.1em]"
      style={{ height: `${ICON_HEIGHT}em`, width: `${((ICON_HEIGHT * icon.width) / icon.height).toFixed(3)}em` }}
    >
      <path d={icon.d} fill={icon.color} />
    </svg>
  )
}
