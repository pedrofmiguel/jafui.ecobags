'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { DragTrack } from '@/components/ui/DragTrack'
import type { AboutSlideCopy } from '@/lib/copy'

// ─── Types ───────────────────────────────────────────────────

/**
 * Nine families across eleven sections, and never three of the same in a
 * row. The page is a long read, and a single repeated shape turns it into
 * pagination.
 */
type Layout =
  | 'opener'    // one photograph held off to the right, nothing beside it
  | 'essay'     // heading at the margin, body indented past it, captioned photographs under
  | 'wide'      // one full-bleed band, words beneath
  | 'numbered'  // heading to the right, photograph bleeding off the left, 01./02./03. between
  | 'stat'      // the grey band: one enormous figure, a paragraph beside it
  | 'catalogue' // a grid of pieces, each ruled and numbered
  | 'captioned' // two photographs at different sizes and heights, each with its caption
  | 'plain'     // heading and body, nothing else
  | 'gallery'   // several photographs, irregular

interface CardDef {
  title: string
  body: string
}

interface SectionDef {
  id: string
  title: string
  layout: Layout
  label?: string
  body?: string
  linkLabel?: string
  linkHref?: string
  cards?: CardDef[]
  items?: string[]
  stat?: string
  images?: string[]
  /**
   * How many photographs this section is composed around. Until she uploads
   * her own, that many empty wells are drawn, which is how the design shows
   * them. `images` always wins when it has entries.
   */
  slots?: number
  /**
   * Index-matched to `images`. The design rules a short line under each
   * photograph and sets a small title with a paragraph beneath it, so a
   * caption is two fields rather than one string.
   */
  captions?: { title?: string; body?: string }[]
}

// ─── Data ────────────────────────────────────────────────────

/**
 * Exported so the backoffice can show the current wording as placeholders.
 * Every id here must match a key the backoffice writes, so ids and content
 * fields are unchanged from the previous design; only `layout` moved.
 *
 * Asterisks in a title set that word in a heavier weight of the same family:
 * "A Nossa *Essencia*". The marker lives in the text so the treatment
 * survives the client editing the heading. It used to switch to an italic
 * serif, which no longer exists on this site.
 */
export const SECTIONS: SectionDef[] = [
  {
    id: 'intro',
    slots: 1,
    layout: 'opener',
    label: 'Atelier Já Fui',
    title: 'Damos uma nova vida\naos *tecidos*',
    body: 'Malas, mochilas e acessórios feitos à mão no Porto, a partir de tecidos que já tiveram outra vida.',
  },
  {
    id: 'essencia',
    slots: 5,
    layout: 'essay',
    title: 'A Nossa *Essência*',
    body: 'Transformamos o que seria lixo em tesouros únicos com história e design próprio.\n\nCada peça carrega a memória do tecido de onde veio (um sofá, uma cortina, um lençol) e ganha uma função nova.',
  },
  {
    id: 'paixao',
    slots: 1,
    layout: 'wide',
    title: 'Paixão pela *Transformação*',
    body: 'Este projeto partiu da paixão pela costura e do desejo de transformar, reaproveitar e reutilizar o desperdício que existe na indústria têxtil.\n\nNo nosso atelier, os retalhos de cortinas, sofás, lençóis, entre outros, ganham uma nova história e um novo propósito.',
  },
  {
    id: 'tecidos',
    slots: 1,
    layout: 'numbered',
    label: 'Os Materiais',
    title: 'De onde vêm\nos *tecidos*?',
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
    title: 'Único e *Artesanal*',
    stat: '100%',
    body: 'Cada peça é absolutamente única. Não há duas iguais porque trabalhamos com o que vai aparecendo, materiais com memórias, misturados com o nosso toque e design pessoal.',
  },
  {
    id: 'criamos',
    slots: 10,
    layout: 'catalogue',
    title: 'O Que *Criamos*',
    linkLabel: 'Ver a loja',
    linkHref: '/products',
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
    ],
  },
  {
    id: 'filosofia',
    layout: 'essay',
    label: 'Filosofia',
    title: 'Desperdício *Zero*',
    cards: [
      {
        title: 'Circuito Fechado',
        body: 'Tentamos não gerar mais lixo, por isso usamos o nosso próprio desperdício interno.',
      },
      {
        title: 'Otimização Total',
        body: 'Depois de fazermos as peças maiores, usamos os retalhos que sobram para criar as peças mais pequenas.',
      },
    ],
  },
  {
    id: 'nome',
    layout: 'plain',
    title: 'Porquê *"Já Fui"*?',
    body: 'Queremos dar uma nova vida a tecidos que já foram outras coisas. Já fui cortina, já fui sofá... agora sou parte do teu dia a dia.',
  },
  {
    id: 'impacto',
    slots: 2,
    layout: 'captioned',
    title: 'Impacto na\n*Economia Circular*',
    body: 'O nosso objetivo é reduzir drasticamente o desperdício têxtil, transformando excedentes em valor e promovendo um consumo consciente.',
  },
  {
    id: 'marca',
    slots: 5,
    layout: 'gallery',
    label: 'A Marca',
    title: 'A Já Fui *no mundo*',
    body: 'Mercados, feiras e as pessoas que levam estas peças consigo.',
  },
  {
    id: 'cta',
    layout: 'plain',
    title: 'Vamos dar uma\n*nova vida*?',
    body: 'Visita-nos e dá uma nova história a estas peças!',
  },
]

// ─── Photographs ─────────────────────────────────────────────

/**
 * What each layout does with photographs. A `fixed` layout has a place for
 * exactly `slots` of them and ignores any beyond that; the slider and the
 * gallery take as many as she uploads. `captions` is whether the layout
 * prints a caption under each one.
 */
const PHOTO_LAYOUTS: Partial<Record<Layout, { fixed: boolean; captions: boolean }>> = {
  opener: { fixed: true, captions: true },
  essay: { fixed: false, captions: true },
  wide: { fixed: true, captions: false },
  numbered: { fixed: true, captions: false },
  catalogue: { fixed: true, captions: false },
  captioned: { fixed: true, captions: true },
  gallery: { fixed: false, captions: true },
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

// ─── Motion ──────────────────────────────────────────────────

/**
 * Fades and lifts children the first time they enter view.
 *
 * The transition is a class rather than an inline style so motion-reduce can
 * switch it off; inline would win over the media query. State is set from the
 * observer callback rather than the effect body, which keeps
 * react-hooks/set-state-in-effect quiet.
 */
function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-[700ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${className}`}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? 'none' : 'translateY(18px)',
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}

// ---- Type helpers -------------------------------------------

/** `*word*` becomes the same family at a heavier weight, as in "O Que Criamos". */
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

function Heading({ text, className = '' }: { text: string; className?: string }) {
  return (
    <h2 className={`tracking-[-0.03em] text-ink whitespace-pre-line font-normal ${className}`}>
      <Accent text={text} />
    </h2>
  )
}

function Body({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={`space-y-4 ${className}`}>
      {text.split('\n\n').map((para, i) => (
        <p key={i} className="text-[15px] sm:text-[17px] text-ink leading-[1.3]">
          {para}
        </p>
      ))}
    </div>
  )
}

/**
 * A photograph and, when there is one, its caption: a short rule, a small
 * title, then the description. The rule stops well short of the image's own
 * width in the design, so it is sized to the text rather than the picture.
 */
function Figure({
  src,
  ratio,
  caption,
  className = '',
}: {
  src?: string
  ratio: string
  caption?: { title?: string; body?: string }
  className?: string
}) {
  return (
    <figure className={className}>
      <div className={`relative w-full ${ratio} overflow-hidden bg-[#D9D9D9]`}>
        {src && (
          <>
            <Image src={src} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            <span
              aria-hidden
              className="absolute inset-0 pointer-events-none outline outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]"
            />
          </>
        )}
      </div>
      {caption && (caption.title || caption.body) && (
        <figcaption className="mt-3 max-w-[42ch]">
          <span aria-hidden className="block h-px w-[60%] bg-ink mb-1.5" />
          {caption.title && <p className="text-[10px] text-ink mb-2.5">{caption.title}</p>}
          {caption.body && (
            <p className="text-[13px] text-ink leading-[1.4] whitespace-pre-line">{caption.body}</p>
          )}
        </figcaption>
      )}
    </figure>
  )
}

// ---- Page ---------------------------------------------------

const SHELL = 'max-w-[1440px] mx-auto px-6 sm:px-10'

/**
 * A blank override means "not set": the backoffice promises that emptying a
 * field brings the original back.
 */
function pick<T extends string | undefined>(override: string | undefined, fallback: T): string | T {
  return override?.trim() ? override : fallback
}

export function AboutContent({ copy }: { copy?: Record<string, AboutSlideCopy> }) {
  const sections = SECTIONS.map((s) => {
    const over = copy?.[s.id]
    return {
      ...s,
      label: pick(over?.label, s.label),
      title: pick(over?.title, s.title),
      body: pick(over?.body, s.body),
      // Card overrides are padded with empty entries, so they are merged one
      // field at a time; editing one card must not blank its neighbours.
      cards: s.cards?.map((card, i) => ({
        title: pick(over?.cards?.[i]?.title, card.title),
        body: pick(over?.cards?.[i]?.body, card.body),
      })),
      images: over?.images?.length ? over.images : s.images,
      captions: over?.captions?.length ? over.captions : s.captions,
    }
  })

  return (
    <div className="pt-28 pb-32">
      {sections.map((s) => (
        <Section key={s.id} s={s} />
      ))}
    </div>
  )
}

function Section({ s }: { s: SectionDef }) {
  const uploaded = s.images ?? []
  // undefined entries are deliberate: Figure draws a well for each one.
  const images: (string | undefined)[] = uploaded.length
    ? uploaded
    : Array.from({ length: s.slots ?? 0 })
  const cap = (i: number) => s.captions?.[i]

  switch (s.layout) {
    // One photograph held off to the right, a lot of air around it.
    case 'opener':
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          <div className="grid grid-cols-12 gap-x-6 gap-y-8">
            {s.label && (
              <Reveal className="col-span-12 md:col-span-5">
                <p className="text-[11px] text-ink-faint">{s.label}</p>
              </Reveal>
            )}
            {images.length > 0 && (
              <Reveal delay={60} className="col-span-12 md:col-span-7 md:col-start-6">
                <Figure src={images[0]} ratio="aspect-[16/9]" caption={cap(0)} />
              </Reveal>
            )}
            <Reveal delay={120} className="col-span-12 md:col-span-7 md:col-start-1 mt-8">
              <Heading text={s.title} className="text-[clamp(2rem,4.2vw,3rem)] leading-[1.05]" />
              {s.body && <Body text={s.body} className="mt-6 max-w-[42ch]" />}
            </Reveal>
          </div>
        </section>
      )

    // Heading at the margin, body indented past it, photographs beneath at
    // deliberately unequal widths.
    case 'essay':
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          <Reveal>
            <Heading text={s.title} className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.05]" />
          </Reveal>
          {s.body && (
            <Reveal delay={60} className="mt-6 md:pl-[12%]">
              <Body text={s.body} className="max-w-[40ch]" />
            </Reveal>
          )}
          {images.length > 0 && (
            <Reveal delay={90} className="mt-14 md:pl-[16.666%]">
              {/* The negative margin lets the track bleed to the viewport
                  edge while the first slide stays on the text's column. */}
              <DragTrack
                label={s.title.replace(/\*/g, '')}
                trackClassName="-mr-6 sm:-mr-10"
              >
                {images.map((src, i) => (
                  <div
                    key={src ?? i}
                    className="shrink-0 w-[78%] sm:w-[52%] md:w-[38%]"
                  >
                    <Figure src={src} ratio="aspect-[4/3]" caption={cap(i)} />
                  </div>
                ))}
              </DragTrack>
            </Reveal>
          )}
        </section>
      )

    // One band across the page, the words offset beneath it.
    case 'wide':
      return (
        <section className="mb-28 sm:mb-40">
          {images.length > 0 && (
            <Reveal>
              <div className="relative w-full aspect-[16/9] md:aspect-[21/8] overflow-hidden bg-[#D9D9D9]">
                {images[0] && (
                  <Image src={images[0]} alt="" fill sizes="100vw" className="object-cover" />
                )}
              </div>
            </Reveal>
          )}
          <div className={`${SHELL} mt-12`}>
            <div className="grid grid-cols-12 gap-x-6 gap-y-6">
              <Reveal className="col-span-12 md:col-span-5">
                <Heading text={s.title} className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.05]" />
              </Reveal>
              {s.body && (
                <Reveal delay={90} className="col-span-12 md:col-span-6 md:col-start-7">
                  <Body text={s.body} className="max-w-[46ch]" />
                </Reveal>
              )}
            </div>
          </div>
        </section>
      )

    // Heading to the right, photograph running off the left edge, the
    // entries numbered between them.
    case 'numbered': {
      const entries: CardDef[] = s.cards ?? (s.items ?? []).map((title) => ({ title, body: '' }))
      return (
        <section className="mb-28 sm:mb-40 overflow-x-clip">
          <div className={SHELL}>
            <Reveal className="md:text-right">
              {s.label && <p className="text-[11px] text-ink-faint mb-4">{s.label}</p>}
              <Heading
                text={s.title}
                className="text-[clamp(1.9rem,3.8vw,2.9rem)] leading-[1.05] md:ml-auto md:max-w-[18ch]"
              />
            </Reveal>
          </div>

          <div className="mt-12 grid grid-cols-12 gap-x-6 gap-y-10 items-start">
            {images.length > 0 && (
              <Reveal className="col-span-12 md:col-span-5">
                {/* Runs off the left edge rather than sitting inside the
                    gutter, which is what gives this section its asymmetry. */}
                <div className="relative w-full aspect-[4/5] overflow-hidden bg-[#D9D9D9] md:-ml-[8%] md:w-[108%]">
                  {images[0] && (
                    <Image
                      src={images[0]}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 100vw, 45vw"
                      className="object-cover"
                    />
                  )}
                </div>
              </Reveal>
            )}

            <div
              className={`col-span-12 ${
                images.length > 0 ? 'md:col-span-6 md:col-start-7' : 'md:col-span-8 md:col-start-3'
              } px-6 sm:px-10 md:px-0 md:pr-10`}
            >
              {entries.map((entry, i) => (
                <Reveal key={entry.title} delay={i * 60} className={i > 0 ? 'mt-12' : ''}>
                  <p className="text-[clamp(1.6rem,2.6vw,2.1rem)] leading-none tracking-[-0.03em] text-ink tabular-nums">
                    {String(i + 1).padStart(2, '0')}.
                  </p>
                  <p className="text-[15px] sm:text-[17px] text-ink leading-[1.3] mt-1">{entry.title}</p>
                  {entry.body && (
                    <p className="text-[15px] sm:text-[17px] text-ink leading-[1.3] max-w-[34ch]">
                      {entry.body}
                    </p>
                  )}
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )
    }

    // The grey band. Full bleed, so it sits outside the shell.
    case 'stat':
      return (
        <section className="mb-28 sm:mb-40 bg-[#C3C3C3]">
          <div className={`${SHELL} py-20 sm:py-28`}>
            <div className="grid grid-cols-12 gap-x-6 gap-y-6 items-center">
              {s.stat && (
                <Reveal className="col-span-12 md:col-span-6">
                  <p className="text-[clamp(4.5rem,13vw,11rem)] leading-[0.85] tracking-[-0.05em] text-[#535A41] tabular-nums">
                    {s.stat}
                  </p>
                </Reveal>
              )}
              <Reveal
                delay={90}
                className={`col-span-12 ${
                  s.stat ? 'md:col-span-5 md:col-start-8' : 'md:col-span-8 md:col-start-3'
                }`}
              >
                {!s.stat && (
                  <Heading
                    text={s.title}
                    className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.05] mb-5"
                  />
                )}
                {s.body && <Body text={s.body} className="max-w-[34ch]" />}
              </Reveal>
            </div>
          </div>
        </section>
      )

    // Pieces in a grid, each ruled and numbered under its photograph.
    case 'catalogue': {
      const entries: string[] = s.items ?? (s.cards ?? []).map((c) => c.title)
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          <Reveal className="mb-12">
            {s.label && <p className="text-[11px] text-ink-faint mb-4">{s.label}</p>}
            <Heading text={s.title} className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.05]" />
          </Reveal>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
            {entries.map((entry, i) => (
              <Reveal key={entry} delay={(i % 4) * 50}>
                {/* One photograph per piece, in list order; a piece without
                    one keeps its well rather than borrowing another's. */}
                <div className="relative w-full aspect-[4/5] overflow-hidden bg-[#D9D9D9]">
                  {uploaded[i] && (
                    <Image
                      src={uploaded[i]}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      className="object-cover"
                    />
                  )}
                </div>
                <p className="mt-3 pt-2.5 border-t border-ink text-[14px] text-ink">
                  <span className="tabular-nums">{i + 1}.</span> {entry}
                </p>
              </Reveal>
            ))}
          </div>

          {s.linkLabel && s.linkHref && (
            <Reveal className="mt-14">
              <Link
                href={s.linkHref}
                className="inline-block border border-ink text-ink text-[13px] px-10 py-3.5 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
              >
                {s.linkLabel}
              </Link>
            </Reveal>
          )}
        </section>
      )
    }

    // Two photographs at different sizes, the second dropped well below the
    // first so the pair never reads as a row.
    case 'captioned':
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          {(s.title || s.body) && (
            <Reveal className="mb-14 max-w-[42ch]">
              <Heading text={s.title} className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.05]" />
              {s.body && <Body text={s.body} className="mt-5" />}
            </Reveal>
          )}
          <div className="grid grid-cols-12 gap-x-6 gap-y-14">
            {images.length > 0 && (
              <Reveal className="col-span-12 md:col-span-6 md:col-start-2">
                <Figure src={images[0]} ratio="aspect-[4/3]" caption={cap(0)} />
              </Reveal>
            )}
            {images.length > 1 && (
              <Reveal delay={90} className="col-span-12 md:col-span-4 md:col-start-9 md:mt-32">
                <Figure src={images[1]} ratio="aspect-[4/5]" caption={cap(1)} />
              </Reveal>
            )}
          </div>
        </section>
      )

    // Several photographs, irregular.
    case 'gallery': {
      const places = [
        'md:col-span-4 md:col-start-1 md:mt-0',
        'md:col-span-3 md:col-start-6 md:mt-20',
        'md:col-span-4 md:col-start-9 md:mt-4',
        'md:col-span-3 md:col-start-3 md:mt-12',
        'md:col-span-4 md:col-start-7 md:-mt-6',
      ]
      const ratios = ['aspect-[4/5]', 'aspect-square', 'aspect-[3/2]', 'aspect-[3/4]', 'aspect-[5/4]']
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          <Reveal className="max-w-[40ch] mb-14">
            {s.label && <p className="text-[11px] text-ink-faint mb-4">{s.label}</p>}
            <Heading
              text={s.title}
              className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.05] mb-5"
            />
            {s.body && <Body text={s.body} />}
          </Reveal>
          <div className="grid grid-cols-12 gap-x-5 gap-y-8 items-start">
            {images.map((src, i) => (
              <Reveal
                key={src ?? i}
                delay={(i % 3) * 70}
                className={`col-span-6 ${places[i % places.length]}`}
              >
                <Figure src={src} ratio={ratios[i % ratios.length]} caption={cap(i)} />
              </Reveal>
            ))}
          </div>
        </section>
      )
    }

    // Heading and body, nothing else.
    case 'plain':
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          <Reveal className="max-w-[52ch]">
            {s.label && <p className="text-[11px] text-ink-faint mb-4">{s.label}</p>}
            <Heading text={s.title} className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.05]" />
            {s.body && <Body text={s.body} className="mt-6" />}
            {s.linkLabel && s.linkHref && (
              <Link
                href={s.linkHref}
                className="inline-block mt-10 border border-ink text-ink text-[13px] px-10 py-3.5 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
              >
                {s.linkLabel}
              </Link>
            )}
          </Reveal>
        </section>
      )
  }
}
