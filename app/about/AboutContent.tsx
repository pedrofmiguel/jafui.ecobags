'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import { useT } from '@/components/i18n/I18nProvider'
import { Lightbox } from '@/components/ui/Lightbox'
import type { AboutSlideCopy } from '@/lib/copy'
import { slugify } from '@/lib/slug'

// ─── Types ───────────────────────────────────────────────────

/**
 * The page is Figma "Frame 17": six sections, each its own composition,
 * shown one at a time like the slides of a presentation. The order and the
 * single Filosofia card are the client's (23 Nov 2026); Paixão pela
 * Transformação was dropped then.
 */
type Layout =
  | 'feature'   // text left, a slider of photographs running off the right edge
  | 'text'      // heading and body, signed when there is a `cite`
  | 'columns'   // heading, then the cards in three numbered columns
  | 'stat'      // an enormous figure with the heading under it, a paragraph beside it
  | 'catalogue' // heading, then the pieces four to a row, each photographed, numbered and linked
  | 'split'     // heading and cards on the left, a photograph on the right

/** Each section's ground. Olive and ochre are dark, so the header turns white over them. */
type Tone = 'sand' | 'paper' | 'olive' | 'beige' | 'ochre'

const TONES: Record<Tone, { band: string; light: boolean }> = {
  sand: { band: 'bg-[#D4C4A8] text-black', light: false },
  paper: { band: 'bg-paper text-black', light: false },
  olive: { band: 'bg-[#677D36] text-white', light: true },
  beige: { band: 'bg-[#D5C5B0] text-black', light: false },
  ochre: { band: 'bg-[#B36414] text-white', light: true },
}

interface CardDef {
  /**
   * A card without one is only its text: no heading on the page, no title
   * field in the backoffice, and any title saved for it before is ignored.
   */
  title?: string
  body: string
}

interface SectionDef {
  id: string
  layout: Layout
  tone: Tone
  title: string
  /** Unused by this design, kept so the backoffice's shape still type-checks. */
  label?: string
  body?: string
  cards?: CardDef[]
  items?: string[]
  stat?: string
  /** Who the text is signed by. */
  cite?: string
  /**
   * How many photographs the section is drawn around; the backoffice offers
   * that many (or more, where the layout takes more).
   */
  slots?: number
  /**
   * Starting photographs, index-matched to the slots. A photograph uploaded
   * in the backoffice at the same position takes its place.
   */
  images?: (string | undefined)[]
  /** Index-matched to the photographs: a short title and a line or two. */
  captions?: { title?: string; body?: string }[]
  /**
   * Index-matched to `items`: where a piece's card goes. On the page this is
   * the Loja filtered to the types picked for it in the backoffice; here it
   * is only the fallback for a piece that is not a Tipo de Produto at all.
   */
  hrefs?: (string | undefined)[]
}

// ─── Data ────────────────────────────────────────────────────

const CRIAMOS = '/about/criamos'

/**
 * Exported so the backoffice can show the current wording as placeholders.
 * Every id here must match a key the backoffice writes, so ids are kept from
 * the previous design even where the section changed.
 *
 * Asterisks in a title set that word in a heavier weight of the same
 * family, as in "A Nossa *Essência*"; the defaults use none, as the frame
 * sets every title in one weight.
 */
export const SECTIONS: SectionDef[] = [
  {
    id: 'essencia',
    layout: 'feature',
    tone: 'sand',
    slots: 5,
    title: 'A Nossa Essência',
    body: 'Transformamos o que seria lixo em tesouros únicos com história e design próprio.\n\nCada peça carrega a memória do tecido de onde veio (um sofá, uma cortina, um lençol) e ganha uma função nova.',
  },
  {
    id: 'tecidos',
    layout: 'columns',
    tone: 'olive',
    title: 'De onde vêm os tecidos?',
    cards: [
      {
        title: 'Indústria Têxtil',
        body: 'Maioritariamente trabalhamos com tecidos de sofás e lençóis, provenientes de retalhos e sobras da indústria têxtil.',
      },
      {
        title: 'Têxteis de Lar',
        body: 'Aproveitamos também cortinas, tapetes, toalhas de mesa e outros têxteis que já não cumprem a sua função original.',
      },
      {
        title: 'Outras Fontes',
        body: 'Roupas antigas e outros tecidos esquecidos também ganham uma nova vida nas nossas mãos.',
      },
    ],
  },
  {
    id: 'unico',
    layout: 'stat',
    tone: 'beige',
    // Shown under the figure; the client's wording (24 Nov 2026).
    title: 'Único (Tal como tu)!',
    stat: '100%',
    body: 'Cada peça é absolutamente única. Não há duas iguais porque trabalhamos com o que vai aparecendo, materiais com memórias, misturados com o nosso toque e design pessoal.',
  },
  {
    id: 'filosofia',
    layout: 'split',
    tone: 'olive',
    slots: 1,
    title: 'Filosofia Desperdício Zero',
    // One block of text with no heading: the client dropped the second card
    // and asked for the first one's title ("Circuito Fechado") to go.
    cards: [
      {
        body: 'Tentamos não gerar mais lixo, por isso usamos o nosso próprio desperdício interno.',
      },
    ],
  },
  {
    // Set like the frame's first slide (title, then the text under it), in
    // ochre; the client's choice, 24 Nov 2026. It was a large quotation.
    id: 'nome',
    layout: 'text',
    tone: 'ochre',
    // A photograph beside the text (client, 25 Nov 2026): hers at the market
    // stall until she uploads another in Textos.
    slots: 1,
    images: ['/about/nome/fundadora.webp'],
    title: 'Porquê "Já Fui"?',
    body: 'Queremos dar uma nova vida a tecidos que já foram outras coisas.\nJá fui cortina, já fui sofá... agora sou parte do teu dia a dia.',
    cite: 'Atelier Já Fui',
  },
  {
    id: 'criamos',
    layout: 'catalogue',
    tone: 'paper',
    title: 'O Que Criamos',
    // Twelve since 24 Nov 2026 (it was ten). Her names and photographs are
    // kept by position, so new pieces only ever go on the end.
    slots: 12,
    items: [
      'Bolsas de cintura',
      'Bolsas tiracolo',
      'Mochilas',
      'Totebags',
      'Necessaires',
      'Sacos de Praia',
      'Almofadas de Praia',
      'Acessórios',
      'Capas de livro',
      'Pedidos personalizados',
      // Placeholders from her catalogue until she names the two new pieces.
      'Porta-óculos',
      'Porta-garrafas',
    ],
    // The frame's own product photographs, matched to the list by eye.
    // Mochilas, Sacos de Praia and Pedidos personalizados had none, nor do
    // the two added later.
    images: [
      `${CRIAMOS}/bolsas-de-cintura.webp`,
      `${CRIAMOS}/bolsas-tiracolo.webp`,
      undefined,
      `${CRIAMOS}/totebags.webp`,
      `${CRIAMOS}/necessaires.webp`,
      undefined,
      `${CRIAMOS}/almofadas-de-praia.webp`,
      `${CRIAMOS}/acessorios.webp`,
      `${CRIAMOS}/capas-de-livro.webp`,
      undefined,
      undefined,
      undefined,
    ],
    // A commission is a conversation, not a type in the Loja.
    hrefs: [...Array<undefined>(9), '/contactos', undefined, undefined],
  },
]

// ─── Photographs ─────────────────────────────────────────────

/**
 * What each layout does with photographs. A `fixed` layout has a place for
 * exactly `slots` of them and ignores any beyond that; the slider takes as
 * many as she uploads. `captions` is whether the layout prints a caption
 * under each one.
 */
const PHOTO_LAYOUTS: Partial<Record<Layout, { fixed: boolean; captions: boolean }>> = {
  feature: { fixed: false, captions: true },
  catalogue: { fixed: true, captions: false },
  split: { fixed: true, captions: false },
  text: { fixed: true, captions: false },
}

/**
 * The photographs a section takes, read by the backoffice so it offers only
 * what the page will show: how many the section is drawn around, the most it
 * can show (undefined when there is no limit), and whether each gets a
 * caption. Null for a section without photographs.
 */
export function photoSlots(
  s: SectionDef
): { slots: number; max?: number; captions: boolean } | null {
  const rule = PHOTO_LAYOUTS[s.layout]
  if (!rule || !s.slots) return null
  return { slots: s.slots, max: rule.fixed ? s.slots : undefined, captions: rule.captions }
}

// ─── Type ────────────────────────────────────────────────────

// Every size is the frame's own, at 1440 by 900, in --s: one frame pixel,
// shrunk to whichever of the window's width or height is tighter, so a
// section always fits its screen the way a slide does (and never grown past
// the frame). Each has a floor, so on a phone the type stays readable.
// The frame's line height is 0.88 throughout; on smaller screens, where
// lines are shorter and the type is set smaller, body copy opens up.
// The floors are what a phone sees, and they are shared: every section
// title is 30px there and every paragraph 17px, so the page reads as one
// text rather than changing size from section to section.
const T70 = 'text-[max(30px,calc(70*var(--s)))] leading-[0.95] lg:leading-[0.88]'
const T60 = 'text-[max(30px,calc(60*var(--s)))] leading-[0.95] lg:leading-[0.88]'
const T50 = 'text-[max(28px,calc(50*var(--s)))] leading-[0.88]'
const T40 = 'text-[max(22px,calc(40*var(--s)))] leading-[0.95] lg:leading-[0.88]'
// On a phone (below md, where the page scrolls rather than running as a
// deck) body copy is set at 1.5: at 1.1 the client's paragraphs read as a
// block (28 Nov 2026). The deck keeps the frame's tighter lines.
const BODY_LEADING = 'leading-[1.5] md:leading-[1] xl:leading-[0.88]'
const B30 = `text-[max(17px,calc(30*var(--s)))] ${BODY_LEADING}`
const B20 = `text-[max(15px,calc(20*var(--s)))] ${BODY_LEADING}`
const B17 = `text-[max(14px,calc(17*var(--s)))] ${BODY_LEADING}`
const STAT = 'text-[max(110px,calc(300*var(--s)))] leading-[0.88] tracking-[-0.02em]'
// The client's own long paragraphs (Único, Porquê "Já Fui"?) at the frame's
// 0.88 ran line into line, so they are set more openly (24 Nov 2026).
// 1.5 on a phone, as the body copy above.
const PROSE_LEADING = 'leading-[1.5] md:leading-[1.2] lg:leading-[1.15]'
const P30 = `text-[max(17px,calc(30*var(--s)))] ${PROSE_LEADING}`
// Porquê "Já Fui"?: asked bigger twice by the client (25, then 28).
const P36 = `text-[max(19px,calc(36*var(--s)))] ${PROSE_LEADING}`

const SHELL = 'mx-auto w-full max-w-[1440px] px-6 sm:px-10 md:px-[max(40px,calc(66*var(--s)))]'

const pad = (n: number) => String(n).padStart(2, '0')

// ─── Matching a piece to the Loja ────────────────────────────

const SMALL_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'para', 'com'])

/** A name's words, without accents, small words or a plural "s": "Sacos de Praia" is saco, praia. */
function words(slug: string) {
  return slug
    .split('-')
    .filter((w) => w && !SMALL_WORDS.has(w))
    .map((w) => w.replace(/s$/, ''))
}

/**
 * The Tipos de Produto (by slug) a piece of O Que Criamos names, for when
 * none were picked for it in Textos: those whose name holds every word of
 * the piece's. "Bolsas de cintura" finds "Bolsa cintura pequena" and "Bolsa
 * de cintura grande"; "Acessórios" finds nothing, and stays a plain card
 * until types are picked for it.
 */
function matchingTypes(item: string, typeSlugs: string[]) {
  const wanted = words(slugify(item))
  if (wanted.length === 0) return []
  return [...new Set(typeSlugs)].filter((slug) => {
    const have = words(slug)
    return wanted.every((w) => have.includes(w))
  })
}

/** `*word*` becomes the same family at a heavier weight. */
function Accent({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean)
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('*') && part.endsWith('*') ? (
          <strong key={i} className="font-semibold">
            {part.slice(1, -1)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

/** Paragraphs split on a blank line, one blank line apart, as the frame spaces them. */
function Paragraphs({ text, className = '' }: { text?: string; className?: string }) {
  if (!text) return null
  return (
    <div className={className}>
      {text.split('\n\n').map((para, i) => (
        <p key={i} className={`whitespace-pre-line ${i > 0 ? 'mt-[0.88em]' : ''}`}>
          {para}
        </p>
      ))}
    </div>
  )
}

/**
 * Rises into place each time its section arrives (globals.css, "Sobre: a
 * presentation"), `d` milliseconds after the section's first element.
 */
function Rise({ d = 0, className = '', children }: { d?: number; className?: string; children: React.ReactNode }) {
  return (
    <div data-rise="" style={{ '--d': `${d}ms` } as React.CSSProperties} className={className}>
      {children}
    </div>
  )
}

// ─── The counter ─────────────────────────────────────────────

/** The outlined pill: "02/07" in the mono face. */
function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center h-8 px-[13px] rounded-[68px] border border-current font-mono text-[15px] leading-none tracking-[2.1px]">
      {children}
    </span>
  )
}

function Tag({ text }: { text?: string }) {
  if (!text) return null
  return <p className="mt-3 text-[11px] leading-none tracking-[1.1px] uppercase font-medium">{text}</p>
}

/**
 * One counter for the whole deck, fixed at the top left where every
 * section's pill sits in the frame. As a section arrives its number rolls
 * in (the old one out the top, the new one up from below, reversed going
 * back), and the pill turns white over the olive and ochre grounds. It
 * steps aside once the page scrolls on to the footer.
 */
function Counter({
  index,
  count,
  light,
  away,
  tag,
}: {
  index: number
  count: number
  light: boolean
  away: boolean
  tag?: string
}) {
  const state = (i: number) => (i === index ? 'active' : i < index ? 'before' : 'after')

  return (
    <div
      aria-hidden
      className={`jf-counter hidden deck:block fixed inset-x-0 z-40 top-[max(104px,calc(130*var(--s)))] pointer-events-none transition-[opacity,color] duration-500 ${
        away ? 'opacity-0' : 'opacity-100'
      } ${light ? 'text-white' : 'text-black'}`}
    >
      <div className={SHELL}>
        <Pill>
          <span className="inline-grid overflow-hidden">
            {Array.from({ length: count }, (_, i) => (
              <span
                key={i}
                data-state={state(i)}
                className="[grid-area:1/1] opacity-0 transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=active]:opacity-100 data-[state=after]:translate-y-full data-[state=before]:-translate-y-full motion-reduce:transition-none"
              >
                {pad(i + 1)}
              </span>
            ))}
          </span>
          /{pad(count)}
        </Pill>
        <Tag text={tag} />
      </div>
    </div>
  )
}

// ─── Photographs ─────────────────────────────────────────────

/**
 * A photograph, or the frame's grey well until there is one. Given `onOpen`,
 * a photograph is a button that opens it large, with the zoom cursor.
 */
function Photo({
  src,
  ratio,
  sizes,
  className = '',
  onOpen,
  tabIndex,
}: {
  src?: string
  ratio: string
  sizes: string
  className?: string
  onOpen?: (e: React.MouseEvent) => void
  tabIndex?: number
}) {
  const { t } = useT()
  const box = `relative block w-full overflow-hidden bg-[#D9D9D9] ${ratio}`
  const image = src && (
    <Image src={src} alt="" fill sizes={sizes} draggable={false} className={`object-cover ${className}`} />
  )
  if (src && onOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        tabIndex={tabIndex}
        aria-label={t.common.enlargePhoto}
        className={`${box} cursor-zoom-in`}
      >
        {image}
      </button>
    )
  }
  return <div className={box}>{image}</div>
}

/** One photograph that opens large: the Filosofia section's. */
function OpenablePhoto({ src, ratio, sizes }: { src?: string; ratio: string; sizes: string }) {
  const [viewing, setViewing] = useState<number | null>(null)
  return (
    <>
      <Photo src={src} ratio={ratio} sizes={sizes} onOpen={() => setViewing(0)} />
      {src && <Lightbox images={[src]} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />}
    </>
  )
}

// 44px to the finger, the circle drawn inside it still 32px: the extra is
// the air between the two, so the row looks as it did.
const ARROW =
  'group grid size-11 place-items-center transition-[opacity,scale] duration-200 active:scale-[0.94] disabled:opacity-25 disabled:pointer-events-none'
const ARROW_FACE =
  'grid size-8 place-items-center rounded-full border border-current transition-[background-color] duration-200 group-hover:bg-black/[0.06]'

/**
 * A row of photographs running off the right edge of the screen, one in
 * view at a time. It moves by the arrows, by dragging or swiping sideways,
 * by a sideways trackpad swipe, or by the arrow keys once focused; never by
 * itself. Under it, the photograph's own caption and where you are, "02/05".
 *
 * Tapping the photograph in view opens it large, and the large view pages
 * through the others with the slider following; tapping the next one,
 * peeking in from the edge, brings it into view. A drag only takes over the
 * pointer once it has moved, so a plain tap still reaches the photograph.
 */
function Slider({
  images,
  captions,
}: {
  images: (string | undefined)[]
  captions?: { title?: string; body?: string }[]
}) {
  const { t } = useT()
  const n = images.length
  const [current, setCurrent] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; dx: number; moving: boolean } | null>(null)
  // When the last drag ended (event time), so the click that can follow it opens nothing.
  const dragEnded = useRef(-Infinity)
  const [viewing, setViewing] = useState<number | null>(null)
  const photos = images.filter((src): src is string => Boolean(src))

  const to = (i: number) => setCurrent(Math.min(Math.max(i, 0), n - 1))

  function open(i: number, at: number) {
    const src = images[i]
    if (!src || at - dragEnded.current < 300) return
    if (i !== current) return to(i)
    setViewing(photos.indexOf(src))
  }

  // A sideways trackpad swipe: one swipe, one photograph. Not passive, so
  // the same swipe does not also send the browser Back.
  useEffect(() => {
    const el = viewport.current
    if (!el || n < 2) return
    let last = 0
    let armed = false
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      const now = performance.now()
      if (now - last > 200) armed = true
      last = now
      if (!armed || Math.abs(e.deltaX) < 4) return
      armed = false
      setCurrent((c) => Math.min(Math.max(c + Math.sign(e.deltaX), 0), n - 1))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [n])

  // Dragging writes straight to the track's style rather than to state, so a
  // drag does not re-render the slider on every pointer move.
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (n < 2 || (e.pointerType === 'mouse' && e.button !== 0)) return
    drag.current = { id: e.pointerId, x: e.clientX, dx: 0, moving: false }
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    let dx = e.clientX - d.x
    if (!d.moving) {
      // Still a tap until it has travelled a little.
      if (Math.abs(dx) < 6) return
      d.moving = true
      e.currentTarget.setPointerCapture(e.pointerId)
      track.current?.style.setProperty('transition', 'none')
    }
    // Past either end it gives, but grudgingly.
    if ((current === 0 && dx > 0) || (current === n - 1 && dx < 0)) dx /= 3
    d.dx = dx
    track.current?.style.setProperty('--dx', `${dx}px`)
  }

  function onPointerEnd(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.moving) return
    dragEnded.current = e.timeStamp
    track.current?.style.removeProperty('transition')
    track.current?.style.setProperty('--dx', '0px')
    if (d.dx < -50) to(current + 1)
    else if (d.dx > 50) to(current - 1)
  }

  const captioned = captions?.some((c) => c?.title || c?.body)

  return (
    <div>
      <div
        ref={viewport}
        role="region"
        aria-roledescription="carousel"
        aria-label={t.about.photos}
        tabIndex={n > 1 ? 0 : undefined}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') to(current - 1)
          else if (e.key === 'ArrowRight') to(current + 1)
        }}
        // Bleeds to the screen's right edge, as the frame's photograph does.
        className="overflow-hidden -mr-6 sm:-mr-10 md:-mr-[50vw] touch-pan-y select-none outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4"
      >
        <div
          ref={track}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          className={`flex gap-[var(--gap)] [--gap:max(10px,calc(16*var(--s)))] [--w:86%] md:[--w:max(300px,calc(676*var(--s)))] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            n > 1 ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
          style={{ transform: `translate3d(calc(${-current} * (var(--w) + var(--gap)) + var(--dx, 0px)), 0, 0)` }}
        >
          {images.map((src, i) => (
            <div key={i} aria-hidden={i !== current} className="w-[var(--w)] shrink-0">
              <Photo
                src={src}
                ratio="aspect-[676/376]"
                sizes="(max-width: 768px) 86vw, 47vw"
                onOpen={(e) => open(i, e.timeStamp)}
                tabIndex={i === current ? 0 : -1}
              />
            </div>
          ))}
        </div>
      </div>

      {(n > 1 || captioned) && (
        <div className="mt-4 flex items-start justify-between gap-6">
          {/* Every caption is laid in the same cell, so the row is as tall as
              the longest and nothing below it moves as they change. */}
          <div className="grid min-w-0 flex-1">
            {images.map((_, i) => {
              const c = captions?.[i]
              return (
                <div
                  key={i}
                  aria-hidden={i !== current}
                  className={`[grid-area:1/1] transition-opacity duration-500 ${i === current ? 'opacity-100' : 'opacity-0'}`}
                >
                  {(c?.title || c?.body) && (
                    <>
                      <span aria-hidden className="block h-px w-[238px] max-w-full bg-current" />
                      {c.title && <p className="mt-2 text-[10px] leading-[1.01] text-[#363636]">{c.title}</p>}
                      {c.body && (
                        <p
                          className={`mt-[max(10px,calc(20*var(--s)))] max-w-[max(260px,calc(382*var(--s)))] whitespace-pre-line ${B17}`}
                        >
                          {c.body}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )
            })}
          </div>

          {n > 1 && (
            <div className="-mr-1.5 flex shrink-0 items-center">
              <span aria-live="polite" className="mr-0.5 font-mono text-[12px] tracking-[1.6px] tabular-nums">
                {pad(current + 1)}/{pad(n)}
              </span>
              <button
                type="button"
                onClick={() => to(current - 1)}
                disabled={current === 0}
                aria-label={t.about.previousPhoto}
                className={ARROW}
              >
                <span className={ARROW_FACE}>
                  <ArrowLeft size={14} strokeWidth={1.5} />
                </span>
              </button>
              <button
                type="button"
                onClick={() => to(current + 1)}
                disabled={current === n - 1}
                aria-label={t.about.nextPhoto}
                className={ARROW}
              >
                <span className={ARROW_FACE}>
                  <ArrowRight size={14} strokeWidth={1.5} />
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      <Lightbox
        images={photos}
        index={viewing}
        onIndex={(k) => {
          setViewing(k)
          const i = images.indexOf(photos[k])
          if (i >= 0) setCurrent(i)
        }}
        onClose={() => setViewing(null)}
      />
    </div>
  )
}

// ─── Back to the top ─────────────────────────────────────────

function subscribeScroll(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true })
  window.addEventListener('resize', onChange)
  return () => {
    window.removeEventListener('scroll', onChange)
    window.removeEventListener('resize', onChange)
  }
}

/** "Voltar ao topo", at the bottom right once the reader has moved on from the start. */
function BackToTop({ visible, onClick }: { visible: boolean; onClick: () => void }) {
  const { t } = useT()
  return (
    <button
      type="button"
      onClick={onClick}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`fixed z-40 right-[max(16px,env(safe-area-inset-right))] bottom-[calc(16px+env(safe-area-inset-bottom))] sm:right-6 sm:bottom-6 inline-flex items-center gap-2 h-11 px-4 rounded-full border border-black/15 bg-paper/95 text-ink text-[13px] shadow-[0_2px_12px_rgb(0_0_0/0.08)] backdrop-blur-[2px] transition-[opacity,translate,scale] duration-200 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.96] motion-reduce:transition-none ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
      }`}
    >
      <ArrowUp size={14} strokeWidth={1.5} aria-hidden />
      {t.about.backToTop}
    </button>
  )
}

// ─── The deck ────────────────────────────────────────────────

/** Where a whole section fits its screen. Must match the `deck` variant in globals.css. */
const DECK_QUERY = '(min-width: 48rem) and (min-height: 35rem)'

function subscribeDeck(onChange: () => void) {
  const query = window.matchMedia(DECK_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function useDeck() {
  return useSyncExternalStore(
    subscribeDeck,
    () => window.matchMedia(DECK_QUERY).matches,
    () => false
  )
}

/** How long a change of section holds before the next one is taken. */
const TURN_MS = 850

/** Anything open over the page (the menu, the cart) keeps the scroll for itself. */
function busy(target: EventTarget | null) {
  return (
    document.body.style.overflow === 'hidden' ||
    document.documentElement.hasAttribute('data-base-ui-scroll-locked') ||
    document.body.hasAttribute('data-base-ui-scroll-locked') ||
    (target instanceof Element && target.closest('[role="dialog"]') !== null)
  )
}

const NOSCRIPT =
  '<style>.jf-deck{height:auto!important}.jf-deck>[data-slide]{position:relative!important;opacity:1!important;visibility:visible!important}.jf-deck [data-rise]{opacity:1!important;translate:none!important}.jf-counter{display:none!important}</style>'

// ─── Page ────────────────────────────────────────────────────

/** A blank override means "not set": emptying a field brings the original back. */
function pick<T extends string | undefined>(override: string | undefined, fallback: T): string | T {
  return override?.trim() ? override : fallback
}

/**
 * The Sobre page, built to Figma "Frame 17" and run like a presentation.
 *
 * Where a whole section fits the screen, one gesture moves one section: a
 * flick of the wheel or trackpad, a swipe, or the arrow, Page and space
 * keys. The next section fades in over the last and its content rises, and
 * the counter's number rolls. Scrolling on from the last section reaches the
 * footer. The section is kept in the address (/about#criamos), so coming
 * Back from the Loja returns to it.
 *
 * On phones it is not a presentation: the sections run on as one text, each
 * on its own ground, with no snapping and no full-screen slides, and each
 * section's content rises as it arrives.
 *
 * Once past the first section, a "Voltar ao topo" button takes the reader
 * back to the start: the first slide in the deck, the top on a phone.
 */
export function AboutContent({
  copy,
  tag,
  typeSlugs,
}: {
  copy?: Record<string, AboutSlideCopy>
  /** The small line under the pill ("Portugal · Artesanal · Upcycling"). */
  tag?: string
  /** Each Tipo de Produto's id, to its slug in the Loja's address. */
  typeSlugs?: Record<string, string>
}) {
  const sections: SectionDef[] = SECTIONS.map((s) => {
    const over = copy?.[s.id]
    const rule = PHOTO_LAYOUTS[s.layout]
    const uploaded = (over?.images ?? []).filter(Boolean)
    return {
      ...s,
      title: pick(over?.title, s.title),
      body: pick(over?.body, s.body),
      items: s.items?.map((item, i) => pick(over?.items?.[i], item)),
      stat: pick(over?.stat, s.stat),
      cite: pick(over?.cite, s.cite),
      // Card overrides are padded with empty entries, so they are merged one
      // field at a time; editing one card must not blank its neighbours.
      cards: s.cards?.map((card, i) => ({
        title: card.title === undefined ? undefined : pick(over?.cards?.[i]?.title, card.title),
        body: pick(over?.cards?.[i]?.body, card.body),
      })),
      // A fixed layout's uploads replace its starting photographs one place
      // at a time; the slider shows hers, or its empty wells until she has
      // uploaded any.
      images:
        !rule || !s.slots
          ? undefined
          : rule.fixed
            ? Array.from({ length: s.slots }, (_, i) => over?.images?.[i] ?? s.images?.[i])
            : uploaded.length
              ? uploaded
              : Array.from({ length: s.slots }, (_, i) => s.images?.[i]),
      captions: over?.captions?.length ? over.captions : s.captions,
      // A piece opens the Loja filtered to the types picked for it, all of
      // them at once; with none picked, to the types its name matches; and
      // with no match either, the whole Loja, so no card is a dead end.
      hrefs: s.items?.map((item, i) => {
        const picked = [
          ...new Set((over?.shopTypes?.[i] ?? []).map((id) => typeSlugs?.[id]).filter(Boolean)),
        ]
        const slugs = picked.length ? picked : matchingTypes(item, Object.values(typeSlugs ?? {}))
        return slugs.length ? `/products?tipo=${slugs.join(',')}` : (s.hrefs?.[i] ?? '/products')
      }),
    }
  })
  const count = sections.length

  const deck = useDeck()
  const [index, setIndex] = useState(0)
  const indexRef = useRef(0)
  // Phones: the sections that have scrolled into view, whose content has risen.
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]))
  // The page has scrolled on past the deck, to the footer.
  const [away, setAway] = useState(false)
  const deckRef = useRef<HTMLDivElement>(null)
  // The deck's own way to change section, for the back-to-top button.
  const showRef = useRef<((i: number) => void) | null>(null)
  // Phones: more than a screen down the page.
  const far = useSyncExternalStore(subscribeScroll, () => window.scrollY > window.innerHeight, () => false)

  // The deck: one gesture, one section.
  useEffect(() => {
    if (!deck) return
    const last = count - 1
    const ids = SECTIONS.map((s) => s.id)
    let heldUntil = 0

    const show = (next: number) => {
      const i = Math.min(Math.max(next, 0), last)
      if (i === indexRef.current) return
      indexRef.current = i
      heldUntil = performance.now() + TURN_MS
      setIndex(i)
      window.history.replaceState(null, '', i === 0 ? window.location.pathname : `#${ids[i]}`)
    }
    showRef.current = show

    // Arriving on /about#criamos, as Back from the Loja does.
    const start = ids.indexOf(decodeURIComponent(window.location.hash.slice(1)))
    const frame = start > 0 ? requestAnimationFrame(() => show(start)) : 0

    // A trackpad keeps sending wheel events for a second or more after the
    // fingers lift, so a gesture is a run of events with no pause in it, and
    // only its first can turn a section. A sharp new push in the middle of a
    // glide counts as a new gesture. Each gesture is decided once: it turns
    // sections (deck), or it scrolls the page, to and from the footer.
    let lastWheel = 0
    let lastSize = 0
    let lastTurn = 0
    let mode: 'deck' | 'page' = 'deck'
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || busy(e.target) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      const dir = Math.sign(e.deltaY)
      if (!dir) return
      const now = performance.now()
      const size = Math.abs(e.deltaY)
      const fresh = now - lastWheel > 200 || (size > lastSize * 2 && size > 20 && now - lastTurn > 700)
      lastWheel = now
      lastSize = size
      if (fresh) mode = window.scrollY > 1 || (dir > 0 && indexRef.current === last) ? 'page' : 'deck'
      if (mode === 'page') return
      e.preventDefault()
      if (fresh && now >= heldUntil) {
        lastTurn = now
        show(indexRef.current + dir)
      }
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || busy(e.target) || window.scrollY > 1) return
      const target = e.target instanceof Element ? e.target : null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      // Space on a button presses it.
      const space = e.key === ' ' && !target?.closest('button, [role="button"]')
      let dir = 0
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || (space && !e.shiftKey)) dir = 1
      else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (space && e.shiftKey)) dir = -1
      else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        show(e.key === 'Home' ? 0 : last)
        return
      }
      // Past the last section the keys scroll the page on to the footer.
      if (!dir || (dir > 0 && indexRef.current === last)) return
      e.preventDefault()
      if (performance.now() >= heldUntil) show(indexRef.current + dir)
    }

    // The deck does not pan under a finger (touch-action in globals.css), so
    // a swipe is read whole when the finger lifts, and the way on to the
    // footer and back is scrolled for it.
    let touch: { x: number; y: number } | null = null
    const onTouchStart = (e: TouchEvent) => {
      const inside = e.target instanceof Node && deckRef.current?.contains(e.target)
      touch = e.touches.length === 1 && inside ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
    }
    const onTouchEnd = (e: TouchEvent) => {
      const from = touch
      touch = null
      if (!from || busy(e.target)) return
      const dx = e.changedTouches[0].clientX - from.x
      const dy = e.changedTouches[0].clientY - from.y
      // Sideways is the slider's.
      if (Math.abs(dy) < 40 || Math.abs(dy) < Math.abs(dx)) return
      const dir = dy < 0 ? 1 : -1
      if (window.scrollY > 1) {
        if (dir < 0) window.scrollTo({ top: 0, behavior: 'smooth' })
      } else if (dir > 0 && indexRef.current === last) {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
      } else if (performance.now() >= heldUntil) {
        show(indexRef.current + dir)
      }
    }

    const onScroll = () => setAway(window.scrollY > 40)

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      showRef.current = null
      cancelAnimationFrame(frame)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('scroll', onScroll)
    }
  }, [deck, count])

  // Phones: a section's content rises the first time a fifth of it is in view.
  useEffect(() => {
    if (deck) return
    const slides = deckRef.current?.querySelectorAll<HTMLElement>('[data-slide]')
    if (!slides) return
    const observer = new IntersectionObserver(
      (records) => {
        const arrived = records
          .filter((r) => r.isIntersecting)
          .map((r) => Number((r.target as HTMLElement).dataset.slide))
        if (arrived.length === 0) return
        setSeen((prev) => (arrived.every((i) => prev.has(i)) ? prev : new Set([...prev, ...arrived])))
      },
      { threshold: 0.2 }
    )
    slides.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [deck])

  return (
    <div className="[--s:min(1px,calc(100vw/1440),calc((100svh_-_var(--jf-bar,0px))/900))]">
      <noscript dangerouslySetInnerHTML={{ __html: NOSCRIPT }} />
      <Counter
        index={index}
        count={count}
        light={TONES[sections[index].tone].light}
        away={away}
        tag={tag}
      />
      <div ref={deckRef} className="jf-deck">
        {sections.map((s, i) => (
          <Slide
            key={s.id}
            s={s}
            index={i}
            tag={tag}
            active={deck ? i === index : seen.has(i)}
          />
        ))}
      </div>
      <BackToTop
        visible={deck ? index > 0 || away : far}
        onClick={() => {
          showRef.current?.(0)
          window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        }}
      />
    </div>
  )
}

function Slide({
  s,
  index,
  tag,
  active,
}: {
  s: SectionDef
  index: number
  tag?: string
  active: boolean
}) {
  const tone = TONES[s.tone]
  return (
    <section
      id={s.id}
      data-slide={index}
      data-active={active}
      className={`relative flex flex-col overflow-hidden ${tone.band} ${index === 0 ? 'pt-28' : 'pt-14'} pb-14 deck:pt-[max(176px,calc(215*var(--s)))] deck:pb-[max(32px,calc(56*var(--s)))]`}
    >
      {/* What turns the header white. In the deck only the section on
          screen keeps it (globals.css), since all of them lie behind the
          header at once. */}
      {tone.light && <span aria-hidden data-header="light" className="pointer-events-none absolute inset-0" />}

      <div className={`${SHELL} relative flex flex-1 flex-col`}>
        {/* Phones: the line under the deck's pill, once, at the top of the
            text; numbered pills on every section read as slides. */}
        {index === 0 && tag && (
          <div className="deck:hidden -mt-3 mb-8">
            <Tag text={tag} />
          </div>
        )}

        <div className="flex flex-1 flex-col justify-center">
          <Composition s={s} />
        </div>
      </div>
    </section>
  )
}

function Title({ s, className }: { s: SectionDef; className: string }) {
  return (
    <h2 className={`whitespace-pre-line font-medium ${className}`}>
      <Accent text={s.title} />
    </h2>
  )
}

function Composition({ s }: { s: SectionDef }) {
  const images = s.images ?? []

  switch (s.layout) {
    // Text at the left, its foot level with the caption's; the slider starts
    // higher and runs off the right edge.
    case 'feature':
      return (
        <div className="md:grid md:grid-cols-12 md:gap-x-6 md:items-end">
          <Rise className="md:col-span-5 md:row-start-1">
            <Title s={s} className={T70} />
            <Paragraphs
              text={s.body}
              className={`mt-[max(20px,calc(48*var(--s)))] md:max-w-[max(300px,calc(441*var(--s)))] ${B30}`}
            />
          </Rise>
          <Rise d={150} className="mt-10 md:mt-0 md:col-start-7 md:col-span-6 lg:col-start-8 lg:col-span-5 md:row-start-1">
            <Slider images={images} captions={s.captions} />
          </Rise>
        </div>
      )

    // The frame's first slide: the title, then the text under it, signed
    // when there is someone to sign it; a photograph beside it where the
    // section has a place for one (Porquê "Já Fui"?), under it on a phone.
    case 'text': {
      const words = (
        <>
          <Rise>
            <Title s={s} className={`md:max-w-[max(420px,calc(849*var(--s)))] ${T70}`} />
          </Rise>
          <Rise d={120} className={`mt-[max(24px,calc(48*var(--s)))] md:max-w-[max(340px,calc(820*var(--s)))] ${P36}`}>
            <Paragraphs text={s.body} />
            {s.cite && <p className="mt-[0.88em]">{s.cite}</p>}
          </Rise>
        </>
      )
      if (!s.slots) return words
      return (
        <div className="md:flex md:items-center md:justify-between md:gap-x-[calc(80*var(--s))]">
          <div className="md:min-w-0 md:flex-1">{words}</div>
          <Rise d={200} className="mt-10 max-w-sm md:mt-0 md:max-w-none md:flex-shrink-0 md:w-[calc(400*var(--s))]">
            <OpenablePhoto src={images[0]} ratio="aspect-[3/4]" sizes="(max-width: 768px) 100vw, 30vw" />
          </Rise>
        </div>
      )
    }

    // Heading, then the cards in three columns: a big number, a blank line,
    // then the card's title and its text run together.
    case 'columns':
      return (
        <>
          <Rise>
            <Title s={s} className={`text-[#E4E4E4] ${T60}`} />
          </Rise>
          <div className="mt-[max(32px,calc(77*var(--s)))] grid gap-y-10 md:grid-cols-3 md:gap-x-[calc(90*var(--s))] md:pl-[calc(90*var(--s))]">
            {(s.cards ?? []).map((card, i) => (
              <Rise key={i} d={120 + i * 120} className="font-medium text-[#E4E4E4]">
                <p className={`tabular-nums ${T50}`}>{pad(i + 1)}.</p>
                <p className={`mt-[max(16px,calc(44*var(--s)))] ${B30}`}>{card.title}</p>
                {/* Run on from the title in the deck, as the frame sets them;
                    a little apart on a phone, where at 1.5 they read as one
                    paragraph. */}
                {card.body && <p className={`mt-1.5 md:mt-0 ${B30}`}>{card.body}</p>}
              </Rise>
            ))}
          </div>
        </>
      )

    // The figure at the left with the title under it, the paragraph at the
    // right, the two centred on each other.
    case 'stat':
      return (
        <div className="md:flex md:items-center md:justify-between md:gap-x-10">
          <Rise>
            <p className={`-ml-[0.05em] tabular-nums ${STAT}`}>{s.stat}</p>
            <Title s={s} className={`mt-[max(12px,calc(28*var(--s)))] ${T50}`} />
          </Rise>
          <Rise d={150} className="mt-8 md:mt-0 md:max-w-[max(280px,calc(490*var(--s)))]">
            <Paragraphs text={s.body} className={P30} />
          </Rise>
        </div>
      )

    // The title, then the pieces four to a row, each photographed, ruled and
    // numbered, and each a way into the Loja. In the deck the title stands at
    // the left and the three rows at the right: under the title they would
    // not fit a screen. There the columns are sized in frame pixels, so the
    // rows fit whatever the window's height, and the grid keeps to the right
    // margin with any spare width going between it and the title.
    case 'catalogue':
      return (
        <div className="deck:flex deck:items-start deck:justify-between deck:gap-x-[calc(64*var(--s))]">
          <Rise className="deck:max-w-[calc(320*var(--s))]">
            <Title s={s} className={T60} />
          </Rise>
          <ol className="mt-[max(28px,calc(48*var(--s)))] deck:mt-0 grid grid-cols-2 md:grid-cols-4 deck:grid-cols-[repeat(4,calc(200*var(--s)))] gap-x-[max(14px,calc(28*var(--s)))] md:gap-x-[max(24px,calc(40*var(--s)))] gap-y-[max(24px,calc(32*var(--s)))] deck:gap-y-[max(12px,calc(22*var(--s)))]">
            {(s.items ?? []).map((item, i) => {
              const href = s.hrefs?.[i]
              const card = (
                <>
                  <Photo
                    src={images[i]}
                    // Wider in the deck, so three rows fit a laptop's height.
                    ratio="aspect-[3/2] deck:aspect-[16/9]"
                    sizes="(max-width: 768px) 50vw, 16vw"
                    className="transition-[scale] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                  />
                  <span aria-hidden className="block mt-[max(12px,calc(20*var(--s)))] deck:mt-[max(8px,calc(12*var(--s)))] h-px w-[89%] bg-current" />
                  <p className={`mt-[max(8px,calc(12*var(--s)))] deck:mt-[max(6px,calc(8*var(--s)))] font-medium ${B20}`}>
                    <span className="tabular-nums">{i + 1}.</span> {item}
                    {href && (
                      <span
                        aria-hidden
                        className="inline-block ml-1.5 opacity-0 -translate-x-1 transition-[opacity,translate] duration-300 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0"
                      >
                        →
                      </span>
                    )}
                  </p>
                </>
              )
              return (
                <li key={i}>
                  <Rise d={120 + (i % 4) * 70 + Math.floor(i / 4) * 110}>
                    {href ? (
                      <Link
                        href={href}
                        className="group block outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4"
                      >
                        {card}
                      </Link>
                    ) : (
                      card
                    )}
                  </Rise>
                </li>
              )
            })}
          </ol>
        </div>
      )

    // Heading and its card(s) at the left, the photograph at the right.
    case 'split':
      return (
        <div className="md:grid md:grid-cols-12 md:gap-x-6 md:items-center">
          <div className="md:col-span-6">
            <Rise>
              <Title s={s} className={`text-[#E4E4E4] ${T60}`} />
            </Rise>
            {(s.cards ?? []).map((card, i) => (
              <Rise
                key={i}
                d={(i + 1) * 120}
                className={i === 0 ? 'mt-[max(28px,calc(56*var(--s)))]' : 'mt-[max(28px,calc(63*var(--s)))]'}
              >
                {card.title && <h3 className={`font-medium text-[#E4E4E4] ${T40}`}>{card.title}</h3>}
                <Paragraphs
                  text={card.body}
                  className={`${card.title ? 'mt-[max(8px,calc(16*var(--s)))]' : ''} md:max-w-[max(300px,calc(491*var(--s)))] font-medium ${B30}`}
                />

              </Rise>
            ))}
          </div>
          <Rise d={150} className="mt-10 md:mt-0 md:col-start-8 md:col-span-5">
            <div className="md:w-[min(100%,calc(457*var(--s)))]">
              <OpenablePhoto src={images[0]} ratio="aspect-[457/527]" sizes="(max-width: 768px) 100vw, 32vw" />
            </div>
          </Rise>
        </div>
      )
  }
}
