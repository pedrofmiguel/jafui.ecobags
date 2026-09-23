'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { AboutSlideCopy } from '@/lib/copy'

// ─── Types ───────────────────────────────────────────────────

type IconName = 'sofa' | 'house' | 'leaf' | 'scissors' | 'layers'

type Layout =
  | 'hero'
  | 'split'
  | 'cards3'
  | 'cards2'
  | 'stat'
  | 'list'
  | 'quote'
  | 'gallery'
  | 'cta'

interface CardDef {
  icon: IconName
  title: string
  body: string
}

interface SectionDef {
  id: string
  bg: string
  dark?: boolean
  label?: string
  title: string
  body?: string
  layout: Layout
  cards?: CardDef[]
  items?: string[]
  stat?: string
  /** Photograph beside or behind the section. */
  image?: string
  /** Gallery only. */
  images?: string[]
  /** Split sections alternate sides down the page. */
  flip?: boolean
}

// ─── Placeholder photography ─────────────────────────────────

/**
 * TEMPORARY stand-ins so the layout can be judged before the real photographs
 * exist. picsum.photos is a third-party placeholder service — every one of
 * these is meant to be replaced with an actual atelier photo, either here or
 * from Textos once the backoffice image fields land.
 */
const stock = (seed: string, w = 1400, h = 1050) =>
  `https://picsum.photos/seed/jafui-${seed}/${w}/${h}`

// ─── Data ────────────────────────────────────────────────────

/** Exported so the backoffice can show the current wording as placeholders. */
export const SECTIONS: SectionDef[] = [
  {
    id: 'intro',
    bg: '#2C2416',
    dark: true,
    layout: 'hero',
    label: 'Atelier Já Fui',
    title: 'Damos uma nova vida\naos tecidos',
    image: stock('atelier', 2000, 1200),
  },
  {
    id: 'essencia',
    bg: '#F7F3EE',
    layout: 'split',
    label: 'A Nossa Essência',
    title: 'A Nossa Essência',
    body: 'Transformamos o que seria lixo em tesouros únicos com história e design próprio.',
    image: stock('essencia'),
  },
  {
    id: 'paixao',
    bg: '#EDE5D8',
    layout: 'split',
    flip: true,
    label: 'Paixão pela Transformação',
    title: 'Paixão pela\nTransformação',
    body: 'Este projeto partiu da paixão pela costura e do desejo de transformar, reaproveitar e reutilizar o desperdício que existe na indústria têxtil.\n\nNo nosso atelier, os retalhos de cortinas, sofás, lençóis, entre outros, ganham uma nova história e um novo propósito.',
    image: stock('costura'),
  },
  {
    id: 'tecidos',
    bg: '#F7F3EE',
    layout: 'cards3',
    label: 'Os Materiais',
    title: 'De onde vêm\nos tecidos?',
    image: stock('tecidos', 2000, 900),
    cards: [
      {
        icon: 'sofa',
        title: 'Indústria Têxtil',
        body: 'Maioritariamente trabalhamos com tecidos de sofás e lençóis, provenientes de retalhos e sobras da indústria têxtil.',
      },
      {
        icon: 'house',
        title: 'Têxteis de Lar',
        body: 'Aproveitamos também cortinas, tapetes, toalhas de mesa e outros têxteis que já não cumprem a sua função original.',
      },
      {
        icon: 'leaf',
        title: 'Outras Fontes',
        body: 'Roupas antigas e outros tecidos esquecidos também ganham uma nova vida nas nossas mãos.',
      },
    ],
  },
  {
    id: 'unico',
    bg: '#EDE5D8',
    layout: 'stat',
    label: 'Cada Peça',
    title: 'Único e Artesanal',
    stat: '100%',
    body: 'Cada peça é absolutamente única. Não há duas iguais porque trabalhamos com o que vai aparecendo, materiais com memórias, misturados com o nosso toque e design pessoal.',
    image: stock('unico'),
  },
  {
    id: 'criamos',
    bg: '#F7F3EE',
    layout: 'list',
    flip: true,
    label: 'O Que Criamos',
    title: 'O Que Criamos',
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
    bg: '#EDE5D8',
    layout: 'cards2',
    label: 'Filosofia',
    title: 'Desperdício Zero',
    cards: [
      {
        icon: 'scissors',
        title: 'Circuito Fechado',
        body: 'Tentamos não gerar mais lixo, por isso usamos o nosso próprio desperdício interno.',
      },
      {
        icon: 'layers',
        title: 'Otimização Total',
        body: 'Depois de fazermos as peças maiores, usamos os retalhos que sobram para criar as peças mais pequenas.',
      },
    ],
  },
  {
    id: 'nome',
    bg: '#2C2416',
    dark: true,
    layout: 'quote',
    label: 'Porquê Já Fui',
    title: 'Porquê "Já Fui"?',
    body: 'Queremos dar uma nova vida a tecidos que já foram outras coisas. Já fui cortina, já fui sofá... agora sou parte do teu dia a dia.',
    image: stock('retalhos', 2000, 1100),
  },
  {
    id: 'impacto',
    bg: '#F7F3EE',
    layout: 'split',
    label: 'Impacto',
    title: 'Impacto na\nEconomia Circular',
    body: 'O nosso objetivo é reduzir drasticamente o desperdício têxtil, transformando excedentes em valor e promovendo um consumo consciente.',
    image: stock('impacto'),
  },
  {
    id: 'marca',
    bg: '#EDE5D8',
    layout: 'gallery',
    label: 'A Marca',
    title: 'A Já Fui no mundo',
    body: 'Mercados, feiras e as pessoas que levam estas peças consigo.',
    images: [
      stock('mercado-1', 900, 900),
      stock('mercado-2', 900, 900),
      stock('pessoas-1', 900, 900),
      stock('pessoas-2', 900, 900),
      stock('feira-1', 900, 900),
      stock('feira-2', 900, 900),
    ],
  },
  {
    id: 'cta',
    bg: '#F7F3EE',
    layout: 'cta',
    label: 'Porto, Portugal',
    title: 'Vamos dar uma\nnova vida?',
    body: 'Visita-nos e dá uma nova história a estas peças!',
  },
]

// ─── Icons ───────────────────────────────────────────────────

function Icon({ name, className }: { name: IconName; className?: string }) {
  const base = {
    viewBox: '0 0 24 24' as const,
    fill: 'none' as const,
    stroke: 'currentColor' as const,
    strokeWidth: 1.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: className ?? 'w-6 h-6',
    'aria-hidden': true as const,
  }
  if (name === 'sofa') return (
    <svg {...base}>
      <path d="M3 10V8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2" />
      <rect x="1" y="10" width="22" height="6" rx="2" />
      <path d="M5 16v2" />
      <path d="M19 16v2" />
    </svg>
  )
  if (name === 'house') return (
    <svg {...base}>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  )
  if (name === 'leaf') return (
    <svg {...base}>
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  )
  if (name === 'scissors') return (
    <svg {...base}>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <line x1="20" y1="4" x2="8.12" y2="15.88" />
      <line x1="14.47" y1="14.48" x2="20" y2="20" />
      <line x1="8.12" y1="8.12" x2="12" y2="12" />
    </svg>
  )
  return (
    <svg {...base}>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  )
}

// ─── Reveal on scroll ────────────────────────────────────────

/**
 * Fades and lifts its children the first time they enter the viewport.
 *
 * The transition lives in a class rather than the inline style so
 * motion-reduce can switch it off — an inline transition would win over the
 * media query. Only opacity and transform are inline, and state is set from
 * the observer callback rather than the effect body, which keeps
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
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${className}`}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? 'none' : 'translateY(24px)',
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}

// ─── Pieces ──────────────────────────────────────────────────

function Eyebrow({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <p className="text-[11px] font-semibold tracking-[0.35em] uppercase mb-4" style={{ color }}>
      {children}
    </p>
  )
}

function Photo({ src, alt, ratio }: { src: string; alt: string; ratio: string }) {
  return (
    <div className={`relative w-full ${ratio} overflow-hidden bg-[#D5C5B0]`}>
      <Image src={src} alt={alt} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
    </div>
  )
}

// ─── Section renderer ────────────────────────────────────────

function Section({ s }: { s: SectionDef }) {
  const ink = s.dark ? '#F7F3EE' : '#2C2416'
  const muted = s.dark ? '#A89880' : '#8C7D67'
  const accent = s.dark ? '#A89880' : '#5C4030'
  const paragraphs = (s.body ?? '').split('\n\n').filter(Boolean)

  // ── Hero: full-bleed photograph, everything else sits on top ──
  if (s.layout === 'hero') {
    return (
      <section id={s.id} className="relative min-h-[70svh] flex items-center justify-center overflow-hidden">
        {s.image && (
          <Image src={s.image} alt="" fill priority className="object-cover" sizes="100vw" />
        )}
        <div className="absolute inset-0 bg-[#1A1408]/55" />
        <Reveal className="relative px-6 text-center">
          {s.label && <Eyebrow color="#D4C4A8">{s.label}</Eyebrow>}
          <h1 className="whitespace-pre-line text-3xl md:text-5xl font-light tracking-[0.08em] leading-tight text-[#F7F3EE] text-balance">
            {s.title}
          </h1>
        </Reveal>
      </section>
    )
  }

  // ── Quote: full-bleed photograph behind a single statement ──
  if (s.layout === 'quote') {
    return (
      <section id={s.id} className="relative py-32 md:py-40 flex items-center justify-center overflow-hidden">
        {s.image && <Image src={s.image} alt="" fill className="object-cover" sizes="100vw" />}
        <div className="absolute inset-0 bg-[#1A1408]/75" />
        <Reveal className="relative px-6 max-w-2xl text-center">
          {s.label && <Eyebrow color="#A89880">{s.label}</Eyebrow>}
          <h2 className="whitespace-pre-line text-2xl md:text-3xl font-light tracking-wide italic text-[#F7F3EE] mb-6 text-balance">
            {s.title}
          </h2>
          {paragraphs.map((p, i) => (
            <p key={i} className="text-base md:text-lg leading-relaxed text-[#D4C4A8]">{p}</p>
          ))}
        </Reveal>
      </section>
    )
  }

  // ── Gallery: the brand out in the world ──
  if (s.layout === 'gallery') {
    return (
      <section id={s.id} className="py-24 md:py-32 px-6" style={{ backgroundColor: s.bg }}>
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center mb-12 max-w-xl mx-auto">
            {s.label && <Eyebrow color={accent}>{s.label}</Eyebrow>}
            <h2 className="whitespace-pre-line text-2xl md:text-3xl font-light tracking-[0.08em] mb-4 text-balance" style={{ color: ink }}>
              {s.title}
            </h2>
            {paragraphs.map((p, i) => (
              <p key={i} className="text-sm leading-relaxed" style={{ color: muted }}>{p}</p>
            ))}
          </Reveal>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {(s.images ?? []).map((src, i) => (
              <Reveal key={src} delay={i * 70}>
                <Photo src={src} alt="" ratio="aspect-square" />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ── Cards, with a wide photograph above them ──
  if (s.layout === 'cards3' || s.layout === 'cards2') {
    const cols = s.layout === 'cards3' ? 'md:grid-cols-3' : 'md:grid-cols-2'
    return (
      <section id={s.id} className="py-24 md:py-32 px-6" style={{ backgroundColor: s.bg }}>
        <div className="max-w-6xl mx-auto">
          {s.image && (
            <Reveal className="mb-14">
              <Photo src={s.image} alt="" ratio="aspect-[21/9]" />
            </Reveal>
          )}
          <Reveal className="text-center mb-12">
            {s.label && <Eyebrow color={accent}>{s.label}</Eyebrow>}
            <h2 className="whitespace-pre-line text-2xl md:text-3xl font-light tracking-[0.08em] text-balance" style={{ color: ink }}>
              {s.title}
            </h2>
          </Reveal>
          <div className={`grid grid-cols-1 ${cols} gap-6 max-w-4xl mx-auto`}>
            {(s.cards ?? []).map((card, i) => (
              <Reveal key={card.title} delay={i * 110}>
                <div className="h-full border border-[#A89880]/35 p-7">
                  <span style={{ color: accent }}><Icon name={card.icon} className="w-6 h-6 mb-4" /></span>
                  <p className="text-[12px] font-semibold tracking-[0.2em] uppercase mb-2" style={{ color: ink }}>
                    {card.title}
                  </p>
                  <p className="text-sm leading-relaxed" style={{ color: muted }}>{card.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ── Final call ──
  if (s.layout === 'cta') {
    return (
      <section id={s.id} className="py-28 md:py-36 px-6" style={{ backgroundColor: s.bg }}>
        <Reveal className="max-w-xl mx-auto text-center">
          {s.label && <Eyebrow color={accent}>{s.label}</Eyebrow>}
          <h2 className="whitespace-pre-line text-2xl md:text-4xl font-light tracking-[0.08em] mb-5 text-balance" style={{ color: ink }}>
            {s.title}
          </h2>
          {paragraphs.map((p, i) => (
            <p key={i} className="text-sm leading-relaxed mb-8" style={{ color: muted }}>{p}</p>
          ))}
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
            <Link href="/products" className="bg-ink text-[#F7F3EE] text-xs tracking-widest uppercase px-10 py-3.5 hover:bg-[#8C7D67] transition-colors">
              Ver Loja
            </Link>
            <Link href="/contactos" className="border border-ink text-ink text-xs tracking-widest uppercase px-10 py-3.5 hover:bg-ink hover:text-[#F7F3EE] transition-colors">
              Falar Connosco
            </Link>
          </div>
        </Reveal>
      </section>
    )
  }

  // ── Split: photograph one side, words the other. Alternates down the page. ──
  const text = (
    <Reveal delay={90} className="max-w-md">
      {s.label && <Eyebrow color={accent}>{s.label}</Eyebrow>}
      <h2 className="whitespace-pre-line text-2xl md:text-3xl font-light tracking-[0.08em] mb-5 leading-tight text-balance" style={{ color: ink }}>
        {s.title}
      </h2>

      {s.layout === 'stat' && s.stat && (
        <p className="text-5xl md:text-6xl font-light tracking-tight mb-5" style={{ color: accent }}>
          {s.stat}
        </p>
      )}

      {paragraphs.map((p, i) => (
        <p key={i} className="text-sm md:text-base leading-relaxed mb-4" style={{ color: muted }}>{p}</p>
      ))}

      {s.layout === 'list' && s.items && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 mt-6">
          {s.items.map((item) => (
            <li key={item} className="text-sm flex items-start gap-2" style={{ color: muted }}>
              <span aria-hidden style={{ color: accent }}>—</span>
              {item}
            </li>
          ))}
        </ul>
      )}
    </Reveal>
  )

  const photo = s.image ? (
    <Reveal>
      <Photo src={s.image} alt="" ratio="aspect-[4/5]" />
    </Reveal>
  ) : null

  return (
    <section id={s.id} className="py-24 md:py-32 px-6" style={{ backgroundColor: s.bg }}>
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-20 items-center">
        {s.flip ? (
          <>
            {photo}
            <div className="md:justify-self-end">{text}</div>
          </>
        ) : (
          <>
            <div className="md:order-2">{photo}</div>
            <div className="md:order-1">{text}</div>
          </>
        )}
      </div>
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
  // Layouts, icons, lists and the stat stay in code — only wording and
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
    <>
      {sections.map((s) => (
        <Section key={s.id} s={s} />
      ))}
    </>
  )
}
