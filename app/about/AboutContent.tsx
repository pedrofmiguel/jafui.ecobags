'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { AboutSlideCopy } from '@/lib/copy'

// ─── Types ───────────────────────────────────────────────────

/**
 * Seven families across eleven sections, and never three of the same in a
 * row. The page is a long read, and a single repeated shape turns it into
 * pagination.
 */
type Layout =
  | 'opener'    // the split: photograph one side, words the other
  | 'column'    // a narrow column of words with a photograph offset beside it
  | 'wide'      // one full-bleed band, words beneath
  | 'list'      // ruled entries, numbered
  | 'pair'      // two thoughts side by side, type only
  | 'statement' // one thought, a lot of air
  | 'gallery'   // several photographs, irregular

interface CardDef {
  title: string
  body: string
}

/** Retained so the backoffice's existing shape keeps type-checking. */
interface FloatDef {
  place: string
  offset: string
  ratio: string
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
  floats?: FloatDef[]
}

// ─── Placeholder photography ─────────────────────────────────

/**
 * TEMPORARY stand-ins. picsum.photos is a third-party placeholder service and
 * every one of these is meant to be replaced with a real atelier photograph
 * from the backoffice before launch.
 */
const stock = (seed: string, w = 1200, h = 1500) =>
  `https://picsum.photos/seed/jafui-${seed}/${w}/${h}`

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
    layout: 'opener',
    label: 'Atelier Já Fui',
    title: 'Damos uma nova vida\naos *tecidos*',
    body: 'Malas, mochilas e acessórios feitos à mão no Porto, a partir de tecidos que já tiveram outra vida.',
    images: [stock('atelier', 1300, 1600)],
  },
  {
    id: 'essencia',
    layout: 'column',
    title: 'A Nossa *Essência*',
    body: 'Transformamos o que seria lixo em tesouros únicos com história e design próprio.\n\nCada peça carrega a memória do tecido de onde veio (um sofá, uma cortina, um lençol) e ganha uma função nova.',
    images: [stock('essencia-a', 800, 1000), stock('essencia-b', 900, 700)],
  },
  {
    id: 'paixao',
    layout: 'wide',
    title: 'Paixão pela *Transformação*',
    body: 'Este projeto partiu da paixão pela costura e do desejo de transformar, reaproveitar e reutilizar o desperdício que existe na indústria têxtil.\n\nNo nosso atelier, os retalhos de cortinas, sofás, lençóis, entre outros, ganham uma nova história e um novo propósito.',
    images: [stock('costura', 2200, 1100)],
  },
  {
    id: 'tecidos',
    layout: 'list',
    label: 'Os Materiais',
    title: 'De onde vêm\nos *tecidos*?',
    images: [stock('tecidos', 900, 1200)],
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
    layout: 'statement',
    title: 'Único e *Artesanal*',
    stat: '100%',
    body: 'Cada peça é absolutamente única. Não há duas iguais porque trabalhamos com o que vai aparecendo, materiais com memórias, misturados com o nosso toque e design pessoal.',
  },
  {
    id: 'criamos',
    layout: 'list',
    title: 'O Que *Criamos*',
    linkLabel: 'Ver a loja',
    linkHref: '/products',
    images: [stock('pecas', 800, 1200)],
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
    layout: 'pair',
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
    layout: 'statement',
    title: 'Porquê *"Já Fui"*?',
    body: 'Queremos dar uma nova vida a tecidos que já foram outras coisas. Já fui cortina, já fui sofá... agora sou parte do teu dia a dia.',
  },
  {
    id: 'impacto',
    layout: 'column',
    title: 'Impacto na\n*Economia Circular*',
    body: 'O nosso objetivo é reduzir drasticamente o desperdício têxtil, transformando excedentes em valor e promovendo um consumo consciente.',
    images: [stock('impacto', 1000, 750)],
  },
  {
    id: 'marca',
    layout: 'gallery',
    label: 'A Marca',
    title: 'A Já Fui *no mundo*',
    body: 'Mercados, feiras e as pessoas que levam estas peças consigo.',
    images: [
      stock('mercado-1', 900, 1150),
      stock('pessoas-1', 900, 900),
      stock('feira-1', 1100, 750),
      stock('pessoas-2', 800, 1100),
      stock('mercado-2', 1000, 800),
    ],
  },
  {
    id: 'cta',
    layout: 'statement',
    title: 'Vamos dar uma\n*nova vida*?',
    body: 'Visita-nos e dá uma nova história a estas peças!',
  },
]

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

// ─── Type helpers ────────────────────────────────────────────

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
        <p key={i} className="text-[14px] sm:text-[15px] text-ink-muted leading-[1.65]">
          {para}
        </p>
      ))}
    </div>
  )
}

function Figure({ src, ratio, className = '' }: { src: string; ratio: string; className?: string }) {
  return (
    <div className={`relative w-full ${ratio} overflow-hidden bg-[#EFEFEF] ${className}`}>
      <Image src={src} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
      <span
        aria-hidden
        className="absolute inset-0 pointer-events-none outline outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]"
      />
    </div>
  )
}

// ─── Page ────────────────────────────────────────────────────

const SHELL = 'max-w-[1400px] mx-auto px-6 sm:px-8'

export function AboutContent({ copy }: { copy?: Record<string, AboutSlideCopy> }) {
  const sections = SECTIONS.map((s) => {
    const over = copy?.[s.id]
    return {
      ...s,
      label: over?.label ?? s.label,
      title: over?.title ?? s.title,
      body: over?.body ?? s.body,
      cards: over?.cards?.length ? (over.cards as CardDef[]) : s.cards,
      images: over?.images?.length ? over.images : s.images,
    }
  })

  return (
    <div className="pb-32">
      {sections.map((s) => (
        <Section key={s.id} s={s} />
      ))}
    </div>
  )
}

function Section({ s }: { s: SectionDef }) {
  const images = s.images ?? []

  switch (s.layout) {
    // The arrival, and the only full-bleed split on the page.
    case 'opener':
      return (
        <section className="grid grid-cols-1 lg:grid-cols-[1fr_440px] xl:grid-cols-[1fr_520px] lg:min-h-[88dvh] mb-28 sm:mb-40">
          <div className="relative min-h-[52dvh] lg:min-h-0 bg-[#EFEFEF]">
            {images[0] && (
              <Image
                src={images[0]}
                alt=""
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 65vw"
                className="object-cover"
              />
            )}
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-white/70 via-white/25 to-transparent pointer-events-none"
            />
          </div>

          <div className="flex flex-col justify-end gap-6 px-6 sm:px-8 pt-16 pb-12 lg:pt-24">
            {s.label && <p className="rise text-[11px] text-ink-faint">{s.label}</p>}
            <Heading text={s.title} className="rise text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05]" />
            {s.body && <Body text={s.body} className="rise max-w-[40ch]" />}
          </div>
        </section>
      )

    // Words held in a narrow column, photographs offset off its edge.
    case 'column':
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          <div className="grid grid-cols-12 gap-x-6 gap-y-10 items-start">
            <Reveal className="col-span-12 md:col-span-5 md:col-start-2">
              {s.label && <p className="text-[11px] text-ink-faint mb-5">{s.label}</p>}
              <Heading text={s.title} className="text-[clamp(1.75rem,3.2vw,2.5rem)] leading-[1.1] mb-6" />
              {s.body && <Body text={s.body} className="max-w-[42ch]" />}
            </Reveal>

            {images[0] && (
              <Reveal delay={90} className="col-span-12 md:col-span-4 md:col-start-9 md:mt-20">
                <Figure src={images[0]} ratio="aspect-[4/5]" />
              </Reveal>
            )}
            {images[1] && (
              <Reveal delay={150} className="col-span-12 md:col-span-3 md:col-start-3 md:-mt-10">
                <Figure src={images[1]} ratio="aspect-[5/4]" />
              </Reveal>
            )}
          </div>
        </section>
      )

    // One band across the page, the words offset beneath it.
    case 'wide':
      return (
        <section className="mb-28 sm:mb-40">
          <Reveal>
            {images[0] && (
              <div className="relative w-full aspect-[16/9] md:aspect-[21/8] overflow-hidden bg-[#EFEFEF]">
                <Image src={images[0]} alt="" fill sizes="100vw" className="object-cover" />
              </div>
            )}
          </Reveal>
          <div className={`${SHELL} mt-12`}>
            <div className="grid grid-cols-12 gap-x-6 gap-y-6">
              <Reveal className="col-span-12 md:col-span-5 md:col-start-1">
                <Heading text={s.title} className="text-[clamp(1.75rem,3.2vw,2.5rem)] leading-[1.1]" />
              </Reveal>
              {s.body && (
                <Reveal delay={90} className="col-span-12 md:col-span-5 md:col-start-7">
                  <Body text={s.body} className="max-w-[46ch]" />
                </Reveal>
              )}
            </div>
          </div>
        </section>
      )

    // Ruled entries, numbered. Cards and plain items share the shape.
    case 'list': {
      const entries: CardDef[] =
        s.cards ?? (s.items ?? []).map((title) => ({ title, body: '' }))
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          <div className="grid grid-cols-12 gap-x-6 gap-y-12">
            <Reveal className="col-span-12 md:col-span-4">
              {s.label && <p className="text-[11px] text-ink-faint mb-5">{s.label}</p>}
              <Heading text={s.title} className="text-[clamp(1.75rem,3.2vw,2.5rem)] leading-[1.1]" />
              {s.linkLabel && s.linkHref && (
                <Link
                  href={s.linkHref}
                  className="inline-block mt-8 border border-ink text-ink text-[13px] px-8 py-3 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
                >
                  {s.linkLabel}
                </Link>
              )}
              {images[0] && (
                <div className="hidden md:block mt-12 w-[78%]">
                  <Figure src={images[0]} ratio="aspect-[3/4]" />
                </div>
              )}
            </Reveal>

            <div className="col-span-12 md:col-span-7 md:col-start-6">
              {entries.map((entry, i) => (
                <Reveal key={entry.title} delay={i * 45}>
                  <div className="grid grid-cols-12 gap-x-5 py-5 border-t border-border">
                    <p className="col-span-2 text-[13px] text-ink-faint tabular-nums leading-relaxed">
                      {String(i + 1).padStart(2, '0')}.
                    </p>
                    <div className="col-span-10">
                      <p className="text-[15px] text-ink tracking-[-0.01em]">{entry.title}</p>
                      {entry.body && (
                        <p className="text-[14px] text-ink-muted leading-[1.65] mt-1.5 max-w-[46ch]">
                          {entry.body}
                        </p>
                      )}
                    </div>
                  </div>
                </Reveal>
              ))}
              <div className="border-t border-border" />
            </div>
          </div>
        </section>
      )
    }

    // Two thoughts, type only, no photograph to divide attention.
    case 'pair':
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          <Reveal className="max-w-[40ch] mb-14">
            {s.label && <p className="text-[11px] text-ink-faint mb-5">{s.label}</p>}
            <Heading text={s.title} className="text-[clamp(1.75rem,3.2vw,2.5rem)] leading-[1.1]" />
          </Reveal>
          <div className="grid grid-cols-12 gap-x-6 gap-y-10">
            {(s.cards ?? []).map((card, i) => (
              <Reveal
                key={card.title}
                delay={i * 90}
                className={`col-span-12 md:col-span-4 ${i === 0 ? 'md:col-start-1' : 'md:col-start-7 md:mt-16'}`}
              >
                <div className="border-t border-ink pt-5">
                  <p className="text-[15px] text-ink tracking-[-0.01em] mb-2">{card.title}</p>
                  <p className="text-[14px] text-ink-muted leading-[1.65]">{card.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )

    // One thought, a lot of air. The figure, where there is one, is the visual.
    case 'statement':
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          <div className="grid grid-cols-12 gap-x-6 gap-y-8">
            {s.stat && (
              <Reveal className="col-span-12 md:col-span-3 md:col-start-1">
                <p className="text-[clamp(3rem,8vw,6rem)] leading-none tracking-[-0.04em] text-ink-faint tabular-nums">
                  {s.stat}
                </p>
              </Reveal>
            )}
            <Reveal
              delay={s.stat ? 90 : 0}
              className={`col-span-12 ${s.stat ? 'md:col-span-7 md:col-start-5' : 'md:col-span-8 md:col-start-3'}`}
            >
              <Heading text={s.title} className="text-[clamp(1.9rem,4vw,3rem)] leading-[1.08] mb-6" />
              {s.body && <Body text={s.body} className="max-w-[48ch]" />}
            </Reveal>
          </div>
        </section>
      )

    // The gallery: several photographs at different sizes and offsets.
    case 'gallery': {
      const places = [
        'md:col-span-4 md:col-start-1 md:mt-0',
        'md:col-span-3 md:col-start-6 md:mt-20',
        'md:col-span-4 md:col-start-9 md:mt-4',
        'md:col-span-3 md:col-start-3 md:mt-12',
        'md:col-span-4 md:col-start-7 md:-mt-6',
      ]
      const ratios = [
        'aspect-[4/5]',
        'aspect-square',
        'aspect-[3/2]',
        'aspect-[3/4]',
        'aspect-[5/4]',
      ]
      return (
        <section className={`${SHELL} mb-28 sm:mb-40`}>
          <Reveal className="max-w-[40ch] mb-14">
            {s.label && <p className="text-[11px] text-ink-faint mb-5">{s.label}</p>}
            <Heading text={s.title} className="text-[clamp(1.75rem,3.2vw,2.5rem)] leading-[1.1] mb-5" />
            {s.body && <Body text={s.body} className="max-w-[42ch]" />}
          </Reveal>

          <div className="grid grid-cols-12 gap-x-5 gap-y-8 items-start">
            {images.map((src, i) => (
              <Reveal
                key={src}
                delay={(i % 3) * 70}
                className={`col-span-6 ${places[i % places.length]}`}
              >
                <Figure src={src} ratio={ratios[i % ratios.length]} />
              </Reveal>
            ))}
          </div>
        </section>
      )
    }
  }
}
