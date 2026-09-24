'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { AboutSlideCopy } from '@/lib/copy'

// ─── Types ───────────────────────────────────────────────────

/**
 * One family per section, deliberately. Six image+text splits in a row is
 * what made the previous pass feel like pagination rather than composition.
 */
type Layout =
  | 'opener'    // the single side-image + text split
  | 'drift'     // words in a narrow column, photographs floating around them
  | 'wide'      // one full-bleed photograph, words offset beneath
  | 'stepped'   // entries stepping down the page past a floating photograph
  | 'numeral'   // the figure is the whole visual
  | 'inventory' // the list, with one tall photograph pushed off-axis
  | 'twin'      // two thoughts, type only
  | 'statement' // one line, a lot of air
  | 'scatter'   // the gallery, irregular
  | 'close'

interface CardDef {
  title: string
  body: string
}

/** A photograph placed by hand: where it sits across 12 columns, and how far off the baseline. */
interface FloatDef {
  /** Tailwind column placement, e.g. 'md:col-span-3 md:col-start-9'. */
  place: string
  /** Vertical offset. Irregular on purpose. */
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
  image?: string
  images?: string[]
  /** How each photograph is placed. Index-matched to images. */
  floats?: FloatDef[]
}

// ─── Placeholder photography ─────────────────────────────────

/**
 * TEMPORARY stand-ins. picsum.photos is a third-party placeholder service and
 * every one of these is meant to be replaced with a real atelier photograph
 * from the backoffice.
 */
const stock = (seed: string, w = 1200, h = 1500) =>
  `https://picsum.photos/seed/jafui-${seed}/${w}/${h}`

// ─── Data ────────────────────────────────────────────────────

/**
 * Exported so the backoffice can show the current wording as placeholders.
 *
 * Asterisks in a title become italic: "A Nossa *Essencia*" sets the second
 * word in the display serif's italic. The marker lives in the text, so the
 * treatment survives the client editing the heading.
 */
export const SECTIONS: SectionDef[] = [
  {
    id: 'intro',
    layout: 'opener',
    label: 'Atelier Já Fui',
    title: 'Damos uma nova vida\naos *tecidos*',
    body: 'Malas, mochilas e acessórios feitos à mão no Porto, a partir de tecidos que já tiveram outra vida.',
    image: stock('atelier', 1300, 1600),
  },
  {
    id: 'essencia',
    layout: 'drift',
    title: 'A Nossa *Essência*',
    body: 'Transformamos o que seria lixo em tesouros únicos com história e design próprio.\n\nCada peça carrega a memória do tecido de onde veio (um sofá, uma cortina, um lençol) e ganha uma função nova.',
    images: [stock('essencia-a', 800, 1000), stock('essencia-b', 900, 700)],
    floats: [
      { place: 'md:col-span-3 md:col-start-1', offset: 'md:mt-8', ratio: 'aspect-[4/5]' },
      { place: 'md:col-span-4 md:col-start-9', offset: 'md:mt-28', ratio: 'aspect-[5/4]' },
    ],
  },
  {
    id: 'paixao',
    layout: 'wide',
    title: 'Paixão pela *Transformação*',
    body: 'Este projeto partiu da paixão pela costura e do desejo de transformar, reaproveitar e reutilizar o desperdício que existe na indústria têxtil.\n\nNo nosso atelier, os retalhos de cortinas, sofás, lençóis, entre outros, ganham uma nova história e um novo propósito.',
    image: stock('costura', 2200, 1100),
  },
  {
    id: 'tecidos',
    layout: 'stepped',
    label: 'Os Materiais',
    title: 'De onde vêm\nos *tecidos*?',
    images: [stock('tecidos', 900, 1200)],
    floats: [{ place: 'md:col-span-3 md:col-start-1', offset: 'md:mt-32', ratio: 'aspect-[3/4]' }],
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
    layout: 'numeral',
    title: 'Único e *Artesanal*',
    stat: '100%',
    body: 'Cada peça é absolutamente única. Não há duas iguais porque trabalhamos com o que vai aparecendo, materiais com memórias, misturados com o nosso toque e design pessoal.',
  },
  {
    id: 'criamos',
    layout: 'inventory',
    title: 'O Que *Criamos*',
    linkLabel: 'Ver a loja',
    linkHref: '/products',
    images: [stock('pecas', 800, 1200)],
    floats: [{ place: 'md:col-span-3 md:col-start-10', offset: 'md:mt-16', ratio: 'aspect-[2/3]' }],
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
    layout: 'twin',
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
    layout: 'drift',
    title: 'Impacto na\n*Economia Circular*',
    body: 'O nosso objetivo é reduzir drasticamente o desperdício têxtil, transformando excedentes em valor e promovendo um consumo consciente.',
    images: [stock('impacto', 1000, 750)],
    floats: [{ place: 'md:col-span-4 md:col-start-8', offset: 'md:mt-12', ratio: 'aspect-[4/3]' }],
  },
  {
    id: 'marca',
    layout: 'scatter',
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
    floats: [
      { place: 'md:col-span-4 md:col-start-1', offset: '', ratio: 'aspect-[4/5]' },
      { place: 'md:col-span-3 md:col-start-6', offset: 'md:mt-24', ratio: 'aspect-square' },
      { place: 'md:col-span-4 md:col-start-9', offset: 'md:mt-6', ratio: 'aspect-[3/2]' },
      { place: 'md:col-span-3 md:col-start-3', offset: 'md:mt-16', ratio: 'aspect-[3/4]' },
      { place: 'md:col-span-4 md:col-start-7', offset: 'md:-mt-10', ratio: 'aspect-[5/4]' },
    ],
  },
  {
    id: 'cta',
    layout: 'close',
    title: 'Vamos dar uma\n*nova vida*?',
    body: 'Visita-nos e dá uma nova história a estas peças!',
  },
]

// ─── Palette ─────────────────────────────────────────────────

/**
 * The brand's own sand palette, already defined in globals.css and used on
 * every other page. Kept deliberately rather than rotated away from: this is
 * a redesign preserving an existing identity, not a greenfield brief.
 */
const PAPER = '#F9F6F1'
const INK = '#2C2416'
const MUTED = '#6F6353'
const RULE = 'rgba(112,99,83,0.28)'

// ─── Motion ──────────────────────────────────────────────────

/**
 * Fades and lifts children the first time they enter view.
 *
 * The transition is a class rather than an inline style so motion-reduce can
 * switch it off; inline would win over the media query. State is set from the
 * observer callback, not the effect body, which keeps
 * react-hooks/set-state-in-effect quiet.
 */
function Reveal({
  children,
  delay = 0,
  className = '',
  lift = 26,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
  lift?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShown(true)
            io.disconnect()
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-[800ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${className}`}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? 'none' : `translateY(${lift}px)`,
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}

// ─── Type ────────────────────────────────────────────────────

/** Renders *asterisked* runs in the display serif's italic. */
function Accent({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean)
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('*') && part.endsWith('*') ? (
          // leading and padding reserve keep descenders off the clip edge.
          <em key={i} className="italic font-normal leading-[1.1] pb-1 inline-block">
            {part.slice(1, -1)}
          </em>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

/** Rationed: the guidance allows one per three sections, so only four exist. */
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-sans text-[10px] tracking-[0.3em] uppercase mb-5" style={{ color: MUTED }}>
      {children}
    </p>
  )
}

function Display({ text, className = '', tone = INK }: { text: string; className?: string; tone?: string }) {
  return (
    <h2
      className={`font-display font-light whitespace-pre-line leading-[1.1] tracking-[-0.005em] text-balance ${className}`}
      style={{ color: tone }}
    >
      <Accent text={text} />
    </h2>
  )
}

function Prose({ text, className = '' }: { text?: string; className?: string }) {
  if (!text) return null
  return (
    <>
      {text.split('\n\n').filter(Boolean).map((p, i) => (
        <p
          key={i}
          className={`font-serif text-[17px] leading-[1.75] mb-5 last:mb-0 max-w-[58ch] ${className}`}
          style={{ color: MUTED }}
        >
          {p}
        </p>
      ))}
    </>
  )
}

function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group font-sans inline-block text-[10px] tracking-[0.28em] uppercase pb-1 mt-8 relative"
      style={{ color: INK }}
    >
      {children}
      <span
        aria-hidden
        className="absolute left-0 bottom-0 h-px w-full origin-right bg-current transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none group-hover:scale-x-0"
      />
    </Link>
  )
}

/** A photograph placed off-axis. Collapses to a plain stacked image under md. */
function Float({ src, def, delay = 0 }: { src: string; def: FloatDef; delay?: number }) {
  return (
    <Reveal delay={delay} className={`col-span-12 ${def.place} ${def.offset} mb-10 md:mb-0`}>
      <div className={`relative w-full ${def.ratio} overflow-hidden bg-[#E6DCCD]`}>
        <Image src={src} alt="" fill className="object-cover" sizes="(max-width: 768px) 100vw, 33vw" />
      </div>
    </Reveal>
  )
}

/** One canvas. Sections compose inside it; only `wide` breaks out to full bleed. */
function Canvas({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`max-w-[1280px] mx-auto px-6 md:px-10 grid grid-cols-12 gap-x-6 ${className}`}>
      {children}
    </div>
  )
}

// ─── Sections ────────────────────────────────────────────────

function Section({ s }: { s: SectionDef }) {
  const floats = s.floats ?? []
  const images = s.images ?? []

  // ── The single image + text split on the page ──
  if (s.layout === 'opener') {
    return (
      <section id={s.id} className="pt-20 md:pt-24 pb-24 md:pb-32">
        <Canvas className="items-center">
          <Reveal className="col-span-12 md:col-span-5 md:col-start-1 order-2 md:order-1 mt-10 md:mt-0">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Display text={s.title} className="text-[2.4rem] md:text-[3.4rem] mb-6" />
            <Prose text={s.body} />
          </Reveal>
          <Reveal delay={80} className="col-span-12 md:col-span-6 md:col-start-7 order-1 md:order-2">
            <div className="relative w-full aspect-[4/5] overflow-hidden bg-[#E6DCCD]">
              {s.image && (
                <Image src={s.image} alt="" fill priority className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
              )}
            </div>
          </Reveal>
        </Canvas>
      </section>
    )
  }

  // ── Words in a narrow column, photographs drifting around them ──
  if (s.layout === 'drift') {
    return (
      <section id={s.id} className="py-16 md:py-24">
        <Canvas className="items-start">
          <Reveal className="col-span-12 md:col-span-4 md:col-start-5 mb-12 md:mb-0 md:mt-20">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Display text={s.title} className="text-[1.9rem] md:text-[2.4rem] mb-5" />
            <Prose text={s.body} />
          </Reveal>
          {images.map((src, i) => (
            <Float key={src} src={src} def={floats[i] ?? floats[0]} delay={i * 60} />
          ))}
        </Canvas>
      </section>
    )
  }

  // ── One wide photograph, words set beneath and off to one side ──
  if (s.layout === 'wide') {
    return (
      <section id={s.id} className="py-16 md:py-24">
        <Reveal>
          <div className="relative w-full aspect-[16/9] md:aspect-[21/9] overflow-hidden bg-[#E6DCCD]">
            {s.image && <Image src={s.image} alt="" fill className="object-cover" sizes="100vw" />}
          </div>
        </Reveal>
        <Canvas className="mt-12 md:mt-16">
          <Reveal className="col-span-12 md:col-span-4 md:col-start-2">
            <Display text={s.title} className="text-[1.9rem] md:text-[2.4rem]" />
          </Reveal>
          <Reveal delay={60} className="col-span-12 md:col-span-5 md:col-start-7 mt-6 md:mt-0">
            <Prose text={s.body} />
          </Reveal>
        </Canvas>
      </section>
    )
  }

  // ── Entries stepping down past a photograph ──
  if (s.layout === 'stepped') {
    return (
      <section id={s.id} className="py-20 md:py-28">
        <Canvas className="items-start">
          {images.map((src, i) => (
            <Float key={src} src={src} def={floats[i] ?? floats[0]} />
          ))}
          <div className="col-span-12 md:col-span-6 md:col-start-6">
            <Reveal>
              {s.label && <Eyebrow>{s.label}</Eyebrow>}
              <Display text={s.title} className="text-[1.9rem] md:text-[2.4rem] mb-12" />
            </Reveal>
            {(s.cards ?? []).map((card, i) => (
              <Reveal key={card.title} delay={i * 50} className={i > 0 ? 'mt-10' : ''}>
                {/* Stepped inward so the block reads as a descent, not a table. */}
                <div style={{ marginLeft: `${i * 28}px`, borderTop: `1px solid ${RULE}` }} className="pt-5">
                  <p className="font-sans text-[10px] tracking-[0.28em] uppercase mb-2" style={{ color: INK }}>
                    {card.title}
                  </p>
                  <Prose text={card.body} className="text-[16px]" />
                </div>
              </Reveal>
            ))}
          </div>
        </Canvas>
      </section>
    )
  }

  // ── The figure carries the section; no photograph at all ──
  if (s.layout === 'numeral') {
    return (
      <section id={s.id} className="py-28 md:py-44">
        <Canvas className="items-end">
          <Reveal className="col-span-12 md:col-span-5 md:col-start-2">
            <p
              className="font-display font-light leading-[0.85] tracking-[-0.03em] text-[6rem] md:text-[11rem]"
              style={{ color: INK }}
            >
              {s.stat}
            </p>
          </Reveal>
          <Reveal delay={80} className="col-span-12 md:col-span-4 md:col-start-8 mt-8 md:mt-0">
            <Display text={s.title} className="text-[1.7rem] md:text-[2rem] mb-5" />
            <Prose text={s.body} />
          </Reveal>
        </Canvas>
      </section>
    )
  }

  // ── The list, with one tall photograph pushed off-axis ──
  if (s.layout === 'inventory') {
    return (
      <section id={s.id} className="py-20 md:py-28">
        <Canvas className="items-start">
          <Reveal className="col-span-12 md:col-span-3 md:col-start-1">
            <Display text={s.title} className="text-[1.9rem] md:text-[2.4rem]" />
            {s.linkLabel && s.linkHref && <MoreLink href={s.linkHref}>{s.linkLabel}</MoreLink>}
          </Reveal>
          <Reveal delay={60} className="col-span-12 md:col-span-5 md:col-start-5 mt-10 md:mt-2">
            {/* Two loose columns rather than ten hairlined rows. */}
            <ul className="columns-1 sm:columns-2 gap-x-10 font-serif text-[16px]" style={{ color: MUTED }}>
              {(s.items ?? []).map((item) => (
                <li key={item} className="mb-3 break-inside-avoid">{item}</li>
              ))}
            </ul>
          </Reveal>
          {images.map((src, i) => (
            <Float key={src} src={src} def={floats[i] ?? floats[0]} delay={120} />
          ))}
        </Canvas>
      </section>
    )
  }

  // ── Two thoughts, type only ──
  if (s.layout === 'twin') {
    return (
      <section id={s.id} className="py-20 md:py-32">
        <Canvas>
          <Reveal className="col-span-12 md:col-span-4 md:col-start-1 mb-12 md:mb-0">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Display text={s.title} className="text-[1.9rem] md:text-[2.4rem]" />
          </Reveal>
          {(s.cards ?? []).map((card, i) => (
            <Reveal
              key={card.title}
              delay={i * 60}
              className={`col-span-12 md:col-span-3 ${i === 0 ? 'md:col-start-6' : 'md:col-start-10'} ${
                i === 1 ? 'mt-10 md:mt-16' : 'md:mt-2'
              }`}
            >
              <div className="pt-5" style={{ borderTop: `1px solid ${RULE}` }}>
                <p className="font-sans text-[10px] tracking-[0.28em] uppercase mb-2" style={{ color: INK }}>
                  {card.title}
                </p>
                <Prose text={card.body} className="text-[16px]" />
              </div>
            </Reveal>
          ))}
        </Canvas>
      </section>
    )
  }

  // ── One line, a lot of air ──
  if (s.layout === 'statement') {
    return (
      <section id={s.id} className="py-32 md:py-48">
        <Canvas>
          <Reveal className="col-span-12 md:col-span-7 md:col-start-4">
            <Display text={s.title} className="text-[2rem] md:text-[3rem] mb-7" />
            <Prose text={s.body} className="text-[18px]" />
          </Reveal>
        </Canvas>
      </section>
    )
  }

  // ── The gallery, placed by hand rather than gridded ──
  if (s.layout === 'scatter') {
    return (
      <section id={s.id} className="py-20 md:py-28">
        <Canvas className="mb-14 md:mb-20">
          <Reveal className="col-span-12 md:col-span-5 md:col-start-1">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Display text={s.title} className="text-[1.9rem] md:text-[2.6rem] mb-5" />
            <Prose text={s.body} />
          </Reveal>
        </Canvas>
        <Canvas className="items-start gap-y-4">
          {images.map((src, i) => (
            <Float key={src} src={src} def={floats[i] ?? floats[0]} delay={(i % 3) * 60} />
          ))}
        </Canvas>
      </section>
    )
  }

  // ── Close ──
  return (
    <section id={s.id} className="pt-24 pb-32 md:pt-32 md:pb-48">
      <Canvas>
        <Reveal className="col-span-12 md:col-span-6 md:col-start-4 text-center">
          <Display text={s.title} className="text-[2.2rem] md:text-[3rem] mb-6" />
          <div className="flex justify-center">
            <Prose text={s.body} className="text-center" />
          </div>
          <div className="flex flex-col sm:flex-row gap-10 items-center justify-center">
            <MoreLink href="/products">Ver a loja</MoreLink>
            <MoreLink href="/contactos">Falar connosco</MoreLink>
          </div>
        </Reveal>
      </Canvas>
    </section>
  )
}

// ─── Main ────────────────────────────────────────────────────

export function AboutContent({
  copy = {},
}: {
  /** Per-section overrides from the backoffice, keyed by section id. */
  copy?: Record<string, AboutSlideCopy>
}) {
  // Composition, lists and the figure stay in code. Wording and photographs
  // are editable; card overrides match by position.
  const sections: SectionDef[] = SECTIONS.map((s) => {
    const o = copy[s.id]
    if (!o) return s
    return {
      ...s,
      label: o.label?.trim() || s.label,
      title: o.title?.trim() || s.title,
      body: o.body?.trim() || s.body,
      image: o.image?.trim() || s.image,
      images: o.images?.length ? o.images : s.images,
      cards: s.cards?.map((card, i) => ({
        ...card,
        title: o.cards?.[i]?.title?.trim() || card.title,
        body: o.cards?.[i]?.body?.trim() || card.body,
      })),
    }
  })

  return (
    <div style={{ backgroundColor: PAPER }}>
      {sections.map((s) => (
        <Section key={s.id} s={s} />
      ))}
    </div>
  )
}
