'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { AboutSlideCopy } from '@/lib/copy'

// ─── Types ───────────────────────────────────────────────────

type Layout = 'opening' | 'compose' | 'materials' | 'twin' | 'quote' | 'gallery' | 'cta'

interface CardDef {
  title: string
  body: string
}

interface Placed {
  src: string
  /** Column span and vertical offset on the 12-col canvas. */
  place: string
  ratio: string
}

interface SectionDef {
  id: string
  title: string
  layout: Layout
  label?: string
  body?: string
  cards?: CardDef[]
  items?: string[]
  stat?: string
  image?: string
  images?: string[]
  /** Where the words sit. Deliberately irregular from section to section. */
  textPlace?: string
  /** Where the photograph sits, and how tall it is. */
  imagePlace?: string
  ratio?: string
}

// ─── Placeholder photography ─────────────────────────────────

/**
 * TEMPORARY stand-ins so the composition can be judged before the real
 * photographs exist. picsum.photos is a third-party placeholder service —
 * every one of these is meant to be replaced with an actual atelier photo.
 */
const stock = (seed: string, w = 1200, h = 1500) =>
  `https://picsum.photos/seed/jafui-${seed}/${w}/${h}`

// ─── Data ────────────────────────────────────────────────────

/** Exported so the backoffice can show the current wording as placeholders. */
export const SECTIONS: SectionDef[] = [
  {
    id: 'intro',
    layout: 'opening',
    label: 'Atelier Já Fui',
    title: 'Damos uma nova vida\naos tecidos',
  },
  {
    id: 'essencia',
    layout: 'compose',
    label: 'A Nossa Essência',
    title: 'A Nossa Essência',
    body: 'Transformamos o que seria lixo em tesouros únicos com história e design próprio.',
    textPlace: 'col-span-12 md:col-span-4 md:col-start-1 md:mt-32',
    imagePlace: 'col-span-12 md:col-span-6 md:col-start-7',
    ratio: 'aspect-[4/5]',
    image: stock('essencia'),
  },
  {
    id: 'paixao',
    layout: 'compose',
    label: 'Paixão pela Transformação',
    title: 'Paixão pela\nTransformação',
    body: 'Este projeto partiu da paixão pela costura e do desejo de transformar, reaproveitar e reutilizar o desperdício que existe na indústria têxtil.\n\nNo nosso atelier, os retalhos de cortinas, sofás, lençóis, entre outros, ganham uma nova história e um novo propósito.',
    textPlace: 'col-span-12 md:col-span-4 md:col-start-9 md:mt-48',
    imagePlace: 'col-span-12 md:col-span-7 md:col-start-1',
    ratio: 'aspect-[5/6]',
    image: stock('costura', 1300, 1560),
  },
  {
    id: 'tecidos',
    layout: 'materials',
    label: 'Os Materiais',
    title: 'De onde vêm\nos tecidos?',
    image: stock('tecidos', 1000, 1250),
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
    layout: 'compose',
    label: 'Cada Peça',
    title: 'Único e Artesanal',
    stat: '100%',
    body: 'Cada peça é absolutamente única. Não há duas iguais porque trabalhamos com o que vai aparecendo, materiais com memórias, misturados com o nosso toque e design pessoal.',
    textPlace: 'col-span-12 md:col-span-5 md:col-start-1',
    imagePlace: 'col-span-12 md:col-span-4 md:col-start-9 md:mt-40',
    ratio: 'aspect-[3/4]',
    image: stock('unico', 900, 1200),
  },
  {
    id: 'criamos',
    layout: 'compose',
    label: 'O Que Criamos',
    title: 'O Que Criamos',
    textPlace: 'col-span-12 md:col-span-6 md:col-start-7 md:mt-24',
    imagePlace: 'col-span-12 md:col-span-5 md:col-start-1',
    ratio: 'aspect-[4/5]',
    image: stock('pecas'),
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
    title: 'Desperdício Zero',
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
    layout: 'quote',
    label: 'Porquê Já Fui',
    title: 'Porquê "Já Fui"?',
    body: 'Queremos dar uma nova vida a tecidos que já foram outras coisas. Já fui cortina, já fui sofá... agora sou parte do teu dia a dia.',
  },
  {
    id: 'impacto',
    layout: 'compose',
    label: 'Impacto',
    title: 'Impacto na\nEconomia Circular',
    body: 'O nosso objetivo é reduzir drasticamente o desperdício têxtil, transformando excedentes em valor e promovendo um consumo consciente.',
    textPlace: 'col-span-12 md:col-span-4 md:col-start-2 md:mt-24',
    imagePlace: 'col-span-12 md:col-span-5 md:col-start-8',
    ratio: 'aspect-[16/11]',
    image: stock('impacto', 1400, 960),
  },
  {
    id: 'marca',
    layout: 'gallery',
    label: 'A Marca',
    title: 'A Já Fui no mundo',
    body: 'Mercados, feiras e as pessoas que levam estas peças consigo.',
    images: [
      stock('mercado-1', 1000, 1250),
      stock('pessoas-1', 1000, 1000),
      stock('feira-1', 1200, 800),
      stock('pessoas-2', 900, 1200),
    ],
  },
  {
    id: 'cta',
    layout: 'cta',
    label: 'Porto, Portugal',
    title: 'Vamos dar uma\nnova vida?',
    body: 'Visita-nos e dá uma nova história a estas peças!',
  },
]

// ─── Palette ─────────────────────────────────────────────────

const PAPER = '#F7F3EE'
const INK = '#2C2416'
const MUTED = '#8C7D67'
const RULE = 'rgba(168,152,128,0.32)'

// ─── Reveal ──────────────────────────────────────────────────

/**
 * Fades and lifts children the first time they enter view.
 *
 * The transition is a class rather than an inline style so motion-reduce can
 * switch it off — inline would win over the media query. State is set from the
 * observer callback, not the effect body, which keeps
 * react-hooks/set-state-in-effect quiet.
 */
function Reveal({
  children,
  delay = 0,
  className = '',
  lift = 28,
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
      { rootMargin: '0px 0px -10% 0px', threshold: 0.06 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${className}`}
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

// ─── Pieces ──────────────────────────────────────────────────

function Eyebrow({ children, tone = MUTED }: { children: React.ReactNode; tone?: string }) {
  return (
    <p className="text-[10px] tracking-[0.42em] uppercase mb-6" style={{ color: tone }}>
      {children}
    </p>
  )
}

/** Large and light with slightly negative tracking — wide tracking on big type is what reads as dated. */
function Title({ children, className = '', tone = INK }: { children: React.ReactNode; className?: string; tone?: string }) {
  return (
    <h2
      className={`whitespace-pre-line font-light leading-[1.12] tracking-[-0.015em] text-balance ${className}`}
      style={{ color: tone }}
    >
      {children}
    </h2>
  )
}

function Body({ text, tone = MUTED, className = '' }: { text?: string; tone?: string; className?: string }) {
  if (!text) return null
  return (
    <>
      {text.split('\n\n').filter(Boolean).map((p, i) => (
        <p key={i} className={`text-[15px] md:text-base leading-[1.85] mb-5 last:mb-0 ${className}`} style={{ color: tone }}>
          {p}
        </p>
      ))}
    </>
  )
}

function Photo({ src, ratio, priority = false }: { src: string; ratio: string; priority?: boolean }) {
  return (
    <div className={`relative w-full ${ratio} overflow-hidden bg-[#E3D8C8]`}>
      <Image
        src={src}
        alt=""
        fill
        priority={priority}
        className="object-cover"
        sizes="(max-width: 768px) 100vw, 45vw"
      />
    </div>
  )
}

/** One 12-column canvas. Every section composes inside it. */
function Canvas({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`max-w-[1240px] mx-auto px-6 grid grid-cols-12 gap-x-6 ${className}`}>
      {children}
    </div>
  )
}

// ─── Sections ────────────────────────────────────────────────

function Section({ s }: { s: SectionDef }) {
  // ── Opening: type only, and a lot of air ──
  if (s.layout === 'opening') {
    return (
      <section id={s.id} className="pt-32 pb-28 md:pt-52 md:pb-44">
        <Canvas>
          <Reveal className="col-span-12 md:col-span-9 md:col-start-2">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Title className="text-[2.5rem] md:text-[4.5rem]">{s.title}</Title>
          </Reveal>
        </Canvas>
      </section>
    )
  }

  // ── The single colour break in the page ──
  if (s.layout === 'quote') {
    return (
      <section id={s.id} className="py-32 md:py-48 my-10" style={{ backgroundColor: INK }}>
        <Canvas>
          <Reveal className="col-span-12 md:col-span-7 md:col-start-3 text-center">
            {s.label && <Eyebrow tone="#A89880">{s.label}</Eyebrow>}
            <Title className="text-[1.9rem] md:text-[2.75rem] italic mb-8" tone={PAPER}>
              {s.title}
            </Title>
            <Body text={s.body} tone="#D4C4A8" />
          </Reveal>
        </Canvas>
      </section>
    )
  }

  // ── Materials: heading left, a tall photo under it, entries stepping down the right ──
  if (s.layout === 'materials') {
    return (
      <section id={s.id} className="py-24 md:py-36">
        <Canvas>
          <Reveal className="col-span-12 md:col-span-4 md:col-start-1">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Title className="text-[2rem] md:text-[2.75rem]">{s.title}</Title>
          </Reveal>

          <div className="col-span-12 md:col-span-6 md:col-start-7 mt-14 md:mt-0">
            {(s.cards ?? []).map((card, i) => (
              <Reveal key={card.title} delay={i * 50} className={i > 0 ? 'mt-12' : ''}>
                <div className="pt-6" style={{ borderTop: `1px solid ${RULE}` }}>
                  <p className="text-[11px] tracking-[0.28em] uppercase mb-3" style={{ color: INK }}>
                    {card.title}
                  </p>
                  <Body text={card.body} />
                </div>
              </Reveal>
            ))}
          </div>

          {s.image && (
            <Reveal className="col-span-12 md:col-span-4 md:col-start-2 mt-16 md:mt-28" delay={80}>
              <Photo src={s.image} ratio="aspect-[4/5]" />
            </Reveal>
          )}
        </Canvas>
      </section>
    )
  }

  // ── Twin: two thoughts side by side, nothing but type ──
  if (s.layout === 'twin') {
    return (
      <section id={s.id} className="py-24 md:py-36">
        <Canvas>
          <Reveal className="col-span-12 md:col-span-4 md:col-start-1 mb-12 md:mb-0">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Title className="text-[2rem] md:text-[2.75rem]">{s.title}</Title>
          </Reveal>
          {(s.cards ?? []).map((card, i) => (
            <Reveal
              key={card.title}
              delay={i * 50}
              className={`col-span-12 md:col-span-3 ${i === 0 ? 'md:col-start-7' : 'md:col-start-10'} mt-10 md:mt-3`}
            >
              <div className="pt-6" style={{ borderTop: `1px solid ${RULE}` }}>
                <p className="text-[11px] tracking-[0.28em] uppercase mb-3" style={{ color: INK }}>
                  {card.title}
                </p>
                <Body text={card.body} />
              </div>
            </Reveal>
          ))}
        </Canvas>
      </section>
    )
  }

  // ── Gallery: scattered, not a grid of equal squares ──
  if (s.layout === 'gallery') {
    const places: Placed[] = [
      { src: '', place: 'col-span-7 md:col-span-5 md:col-start-1', ratio: 'aspect-[4/5]' },
      { src: '', place: 'col-span-5 md:col-span-3 md:col-start-7 mt-16 md:mt-40', ratio: 'aspect-square' },
      { src: '', place: 'col-span-7 md:col-span-4 md:col-start-2 mt-10 md:mt-24', ratio: 'aspect-[3/2]' },
      { src: '', place: 'col-span-5 md:col-span-4 md:col-start-8 md:-mt-24', ratio: 'aspect-[3/4]' },
    ]
    const imgs = s.images ?? []
    return (
      <section id={s.id} className="py-24 md:py-36">
        <Canvas className="mb-16">
          <Reveal className="col-span-12 md:col-span-5 md:col-start-1">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Title className="text-[2rem] md:text-[2.75rem] mb-5">{s.title}</Title>
            <Body text={s.body} />
          </Reveal>
        </Canvas>
        <Canvas className="gap-y-6 items-start">
          {imgs.map((src, i) => {
            const p = places[i % places.length]
            return (
              <Reveal key={src} delay={(i % 2) * 60} className={p.place}>
                <Photo src={src} ratio={p.ratio} />
              </Reveal>
            )
          })}
        </Canvas>
      </section>
    )
  }

  // ── Closing ──
  if (s.layout === 'cta') {
    return (
      <section id={s.id} className="pt-24 pb-36 md:pt-36 md:pb-52">
        <Canvas>
          <Reveal className="col-span-12 md:col-span-6 md:col-start-4 text-center">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Title className="text-[2.2rem] md:text-[3.25rem] mb-6">{s.title}</Title>
            <Body text={s.body} className="mb-10" />
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-center">
              <Link href="/products" className="bg-ink text-[#F7F3EE] text-[11px] tracking-[0.25em] uppercase px-10 py-4 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#8C7D67] active:scale-[0.98] motion-reduce:transition-none">
                Ver Loja
              </Link>
              <Link href="/contactos" className="text-[11px] tracking-[0.25em] uppercase px-10 py-4 transition-colors hover:opacity-60" style={{ color: INK, borderBottom: `1px solid ${RULE}` }}>
                Falar Connosco
              </Link>
            </div>
          </Reveal>
        </Canvas>
      </section>
    )
  }

  // ── Compose: words and photograph placed independently on the canvas ──
  return (
    <section id={s.id} className="py-20 md:py-28">
      <Canvas className="items-start">
        <Reveal className={s.textPlace ?? 'col-span-12 md:col-span-5'} delay={60}>
          {s.label && <Eyebrow>{s.label}</Eyebrow>}
          <Title className="text-[2rem] md:text-[2.75rem] mb-6">{s.title}</Title>

          {s.stat && (
            <p className="text-[4rem] md:text-[5.5rem] font-extralight leading-none tracking-[-0.03em] mb-6" style={{ color: INK }}>
              {s.stat}
            </p>
          )}

          <Body text={s.body} />

          {s.items && (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 mt-8">
              {s.items.map((item) => (
                <li
                  key={item}
                  className="text-[15px] pb-3"
                  style={{ color: MUTED, borderBottom: `1px solid ${RULE}` }}
                >
                  {item}
                </li>
              ))}
            </ul>
          )}
        </Reveal>

        {s.image && (
          <Reveal className={`${s.imagePlace ?? 'col-span-12 md:col-span-6'} mt-12 md:mt-0`}>
            <Photo src={s.image} ratio={s.ratio ?? 'aspect-[4/5]'} />
          </Reveal>
        )}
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
  // Composition, lists and the stat stay in code — only wording and
  // photographs are editable. Card overrides match by position.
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
