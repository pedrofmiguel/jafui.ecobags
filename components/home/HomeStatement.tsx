'use client'

import { Fragment, useEffect, useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { HomeAsset } from './HomeAsset'
import { ShopButton } from '@/components/ui/ShopButton'

/**
 * The image slots set inline in the sentence, sized in em so they scale
 * with the type. Their photographs are chosen in the backoffice
 * (lib/home-photos.ts, STATEMENT_SLOTS); without one, a colour block.
 */
const SLOTS: Record<string, { width: string; shape: string; color: string }> = {
  cortina: { width: '1.9em', shape: 'rounded-full', color: 'var(--color-jf-rust)' },
  sofa: { width: '1.45em', shape: 'rounded-none', color: 'var(--color-jf-olive)' },
  tua: { width: '1.1em', shape: 'rounded-[50%_50%_10px_10px]', color: 'var(--color-jf-linen)' },
}

/**
 * How big the sentence may get, as a share of the screen's height for all
 * of its lines together, and in px, so a short translation does not blow
 * up to fill the width and then run off the bottom.
 */
const MAX_HEIGHT_SHARE = 0.72
const MAX_SIZE = 240

type Token = { kind: 'word'; text: string; muted: boolean } | { kind: 'slot'; name: string }

/**
 * Reads the statement as the dictionary writes it: `[name]` is a slot,
 * `{words}` are muted, everything else is words. Kept as one string per
 * language so the sentence can be translated without the code knowing its
 * grammar.
 */
function tokenize(line: string): Token[] {
  return line
    .split(/(\[[a-z]+\]|\{[^}]+\})/)
    .filter((part) => part.trim())
    .flatMap<Token>((part) => {
      if (part.startsWith('[')) return [{ kind: 'slot', name: part.slice(1, -1) }]
      const muted = part.startsWith('{')
      const text = muted ? part.slice(1, -1) : part
      return text
        .trim()
        .split(/\s+/)
        .map((word) => ({ kind: 'word', text: word, muted }))
    })
}

/**
 * "Já fui [ ] cortina, sofá [ ] e lençol. Agora sou [ ] tua." with an image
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
export function HomeStatement({
  text,
  cta,
  photos = {},
}: {
  text: string
  cta: string
  /** The slots' photographs by slot name. */
  photos?: Record<string, string>
}) {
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
                      {i > 0 && ' '}
                      {token.kind === 'word' ? (
                        <span className={token.muted ? 'text-jf-ink-muted' : undefined}>{token.text}</span>
                      ) : (
                        <Slot name={token.name} src={photos[token.name] ?? null} />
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

function Slot({ name, src }: { name: string; src: string | null }) {
  const slot = SLOTS[name]
  if (!slot) return null
  return (
    <span
      aria-hidden
      data-slot={name}
      className={`relative inline-block h-[0.84em] align-[-0.1em] overflow-hidden ${slot.shape}`}
      style={{ width: slot.width }}
    >
      <HomeAsset fill src={src} color={slot.color} sizes="(max-width: 1024px) 40vw, 360px" />
    </span>
  )
}
