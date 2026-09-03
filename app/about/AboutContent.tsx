'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Link from 'next/link'
import type { AboutSlideCopy } from '@/lib/copy'

// ─── Types ───────────────────────────────────────────────────

type IconName = 'sofa' | 'house' | 'leaf' | 'scissors' | 'layers'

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
  cta?: boolean
  layout?: 'default' | 'cards3' | 'cards2' | 'stat' | 'list' | 'quote'
  cards?: CardDef[]
  items?: string[]
  stat?: string
}

// ─── Data ────────────────────────────────────────────────────

/** Exported so the backoffice can show the current wording as placeholders. */
export const SECTIONS: SectionDef[] = [
  {
    id: 'intro',
    bg: '#F7F3EE',
    label: 'Atelier Já Fui',
    title: 'Damos uma nova vida\naos tecidos',
  },
  {
    id: 'essencia',
    bg: '#EDE5D8',
    label: 'A Nossa Essência',
    title: 'A Nossa Essência',
    body: 'Transformamos o que seria lixo em tesouros únicos com história e design próprio.',
  },
  {
    id: 'paixao',
    bg: '#F7F3EE',
    label: 'Paixão pela Transformação',
    title: 'Paixão pela\nTransformação',
    body: 'Este projeto partiu da paixão pela costura e do desejo de transformar, reaproveitar e reutilizar o desperdício que existe na indústria têxtil.\n\nNo nosso atelier, os retalhos de cortinas, sofás, lençóis, entre outros, ganham uma nova história e um novo propósito.',
  },
  {
    id: 'tecidos',
    bg: '#EDE5D8',
    layout: 'cards3',
    label: 'Os Materiais',
    title: 'De onde vêm\nos tecidos?',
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
    bg: '#F7F3EE',
    layout: 'stat',
    label: 'Cada Peça',
    title: 'Único e Artesanal',
    stat: '100%',
    body: 'Cada peça é absolutamente única. Não há duas iguais porque trabalhamos com o que vai aparecendo, materiais com memórias, misturados com o nosso toque e design pessoal.',
  },
  {
    id: 'criamos',
    bg: '#EDE5D8',
    layout: 'list',
    label: 'O Que Criamos',
    title: 'O Que Criamos',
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
    bg: '#F7F3EE',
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
  },
  {
    id: 'impacto',
    bg: '#F7F3EE',
    label: 'Impacto',
    title: 'Impacto na\nEconomia Circular',
    body: 'O nosso objetivo é reduzir drasticamente o desperdício têxtil, transformando excedentes em valor e promovendo um consumo consciente.',
  },
  {
    id: 'cta',
    bg: '#EDE5D8',
    cta: true,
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
  // layers
  return (
    <svg {...base}>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  )
}

// ─── Vine SVG paths ───────────────────────────────────────────

const STEM_LENGTH = 1700

const LEFT_STEM =
  'M 45 0 C 25 82 60 158 34 238 C 12 312 54 388 28 468 C 8 542 50 618 22 698 C 2 772 44 848 18 928 C 8 968 26 992 36 1000'

const LEFT_LEAVES = [
  { d: 'M 34 238 C 6 224 -5 207 4 192 C 12 179 30 185 34 210 Z', at: 0.15 },
  { d: 'M 34 238 C 62 224 73 207 64 192 C 56 179 38 185 34 210 Z', at: 0.19 },
  { d: 'M 28 468 C 0 454 -11 437 -2 422 C 6 409 24 415 28 440 Z', at: 0.35 },
  { d: 'M 22 698 C -6 684 -17 667 -8 652 C 0 639 18 645 22 670 Z', at: 0.52 },
  { d: 'M 22 698 C 50 684 61 667 52 652 C 44 639 26 645 22 670 Z', at: 0.56 },
  { d: 'M 18 928 C -10 914 -21 897 -12 882 C -4 869 14 875 18 900 Z', at: 0.82 },
  { d: 'M 18 928 C 46 914 57 897 48 882 C 40 869 22 875 18 900 Z', at: 0.86 },
]

const RIGHT_STEM =
  'M 25 0 C 45 82 10 158 36 238 C 58 312 16 388 42 468 C 62 542 20 618 48 698 C 68 772 26 848 52 928 C 62 968 44 992 34 1000'

const RIGHT_LEAVES = [
  { d: 'M 36 238 C 64 224 75 207 66 192 C 58 179 40 185 36 210 Z', at: 0.15 },
  { d: 'M 36 238 C 8 224 -3 207 6 192 C 14 179 32 185 36 210 Z', at: 0.19 },
  { d: 'M 42 468 C 70 454 81 437 72 422 C 64 409 46 415 42 440 Z', at: 0.35 },
  { d: 'M 48 698 C 76 684 87 667 78 652 C 70 639 52 645 48 670 Z', at: 0.52 },
  { d: 'M 48 698 C 20 684 9 667 18 652 C 26 639 44 645 48 670 Z', at: 0.56 },
  { d: 'M 52 928 C 80 914 91 897 82 882 C 74 869 56 875 52 900 Z', at: 0.82 },
  { d: 'M 52 928 C 24 914 13 897 22 882 C 30 869 48 875 52 900 Z', at: 0.86 },
]

function VineLeft({ progress }: { progress: number }) {
  const offset = STEM_LENGTH * (1 - progress)
  return (
    <div className="fixed left-0 top-14 h-[calc(100vh-3.5rem)] w-[72px] pointer-events-none hidden md:block z-[5] overflow-hidden">
      <svg viewBox="0 0 70 1000" preserveAspectRatio="xMidYMid meet" className="w-full h-full overflow-visible">
        <path d={LEFT_STEM} fill="none" stroke="#A89880" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={STEM_LENGTH} strokeDashoffset={offset} style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.25, 0.46, 0.45, 0.94)' }} />
        {LEFT_LEAVES.map((leaf, i) => (
          <path key={i} d={leaf.d} fill="#A89880" fillOpacity={0.18} stroke="#A89880" strokeWidth="0.8" strokeLinecap="round" opacity={progress >= leaf.at ? 1 : 0} style={{ transition: 'opacity 0.7s ease-in-out' }} />
        ))}
      </svg>
    </div>
  )
}

function VineRight({ progress }: { progress: number }) {
  const offset = STEM_LENGTH * (1 - progress)
  return (
    <div className="fixed right-0 top-14 h-[calc(100vh-3.5rem)] w-[72px] pointer-events-none hidden md:block z-[5] overflow-hidden">
      <svg viewBox="0 0 70 1000" preserveAspectRatio="xMidYMid meet" className="w-full h-full overflow-visible">
        <path d={RIGHT_STEM} fill="none" stroke="#A89880" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={STEM_LENGTH} strokeDashoffset={offset} style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.25, 0.46, 0.45, 0.94)' }} />
        {RIGHT_LEAVES.map((leaf, i) => (
          <path key={i} d={leaf.d} fill="#A89880" fillOpacity={0.18} stroke="#A89880" strokeWidth="0.8" strokeLinecap="round" opacity={progress >= leaf.at ? 1 : 0} style={{ transition: 'opacity 0.7s ease-in-out' }} />
        ))}
      </svg>
    </div>
  )
}

// ─── Slide content ────────────────────────────────────────────

function SlideContent({ s }: { s: SectionDef }) {
  const muted = s.dark ? '#A89880' : '#8C7D67'
  const ink = s.dark ? '#F7F3EE' : '#2C2416'
  const labelColor = s.dark ? '#A89880' : '#8C7D67'

  // ── Cards 3 ──
  if (s.layout === 'cards3' && s.cards) {
    return (
      <div className="flex flex-col items-center w-full max-w-2xl">
        {s.label && <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: labelColor }}>{s.label}</p>}
        <h2 className="whitespace-pre-line text-2xl md:text-3xl font-light tracking-[0.08em] text-center mb-8" style={{ color: ink }}>{s.title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
          {s.cards.map((card) => (
            <div key={card.title} className="border p-5" style={{ borderColor: s.dark ? 'rgba(168,152,128,0.2)' : 'rgba(168,152,128,0.3)', background: s.dark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.5)' }}>
              <Icon name={card.icon} className="w-5 h-5 mb-3 text-[#5C4030]" />
              <p className="text-[11px] tracking-widest uppercase font-medium mb-2" style={{ color: ink }}>{card.title}</p>
              <p className="text-xs leading-relaxed" style={{ color: muted }}>{card.body}</p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Cards 2 ──
  if (s.layout === 'cards2' && s.cards) {
    return (
      <div className="flex flex-col items-center w-full max-w-lg">
        {s.label && <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: labelColor }}>{s.label}</p>}
        <h2 className="whitespace-pre-line text-2xl md:text-3xl font-light tracking-[0.08em] text-center mb-8" style={{ color: ink }}>{s.title}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
          {s.cards.map((card) => (
            <div key={card.title} className="border p-6" style={{ borderColor: 'rgba(168,152,128,0.3)', background: 'rgba(255,255,255,0.5)' }}>
              <Icon name={card.icon} className="w-5 h-5 mb-3 text-[#5C4030]" />
              <p className="text-[11px] tracking-widest uppercase font-medium mb-2" style={{ color: ink }}>{card.title}</p>
              <p className="text-xs leading-relaxed" style={{ color: muted }}>{card.body}</p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Stat ──
  if (s.layout === 'stat' && s.stat) {
    return (
      <div className="flex flex-col md:flex-row items-center gap-6 md:gap-14">
        <span className="font-black leading-none tracking-tight" style={{ fontSize: 'clamp(4.5rem, 16vw, 9rem)', color: ink }}>
          {s.stat}
        </span>
        <div className="text-center md:text-left max-w-xs">
          {s.label && <p className="text-[10px] tracking-[0.4em] uppercase mb-2" style={{ color: labelColor }}>{s.label}</p>}
          <h2 className="whitespace-pre-line text-2xl md:text-3xl font-light tracking-[0.08em] mb-4" style={{ color: ink }}>{s.title}</h2>
          {s.body && <p className="text-sm leading-relaxed" style={{ color: muted }}>{s.body}</p>}
        </div>
      </div>
    )
  }

  // ── List ──
  if (s.layout === 'list' && s.items) {
    return (
      <div className="flex flex-col items-center">
        {s.label && <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: labelColor }}>{s.label}</p>}
        <h2 className="whitespace-pre-line text-2xl md:text-3xl font-light tracking-[0.08em] text-center mb-8" style={{ color: ink }}>{s.title}</h2>
        <div className="grid grid-cols-2 gap-x-10 gap-y-2.5">
          {s.items.map((item) => (
            <p key={item} className="text-xs tracking-wider flex items-center gap-2" style={{ color: muted }}>
              <span className="w-1 h-1 rounded-full flex-shrink-0" style={{ background: muted }} />
              {item}
            </p>
          ))}
        </div>
      </div>
    )
  }

  // ── Quote (dark slide) ──
  if (s.layout === 'quote') {
    return (
      <div className="flex flex-col items-center text-center max-w-md">
        {s.label && <p className="text-[10px] tracking-[0.4em] uppercase mb-6" style={{ color: '#A89880' }}>{s.label}</p>}
        <h2 className="whitespace-pre-line text-xl md:text-2xl font-light tracking-widest mb-8" style={{ color: '#F7F3EE' }}>{s.title}</h2>
        <p className="text-base md:text-lg font-light italic leading-relaxed" style={{ color: '#A89880' }}>
          &ldquo;{s.body}&rdquo;
        </p>
      </div>
    )
  }

  // ── Default ──
  const paragraphs = s.body?.split('\n\n') ?? []
  return (
    <div className="flex flex-col items-center">
      {s.label && (
        <p className="text-[10px] tracking-[0.4em] uppercase mb-4 text-center" style={{ color: labelColor }}>
          {s.label}
        </p>
      )}
      <h2
        className={[
          'whitespace-pre-line text-center leading-tight mb-6',
          // One step smaller at base. These titles carry line breaks the
          // client authored against a desktop width; at the old size the first
          // segment no longer fit on a phone and wrapped, orphaning a word.
          s.dark
            ? 'text-xl sm:text-2xl md:text-3xl font-light tracking-wide italic'
            : 'text-2xl sm:text-3xl md:text-4xl font-light tracking-[0.08em]',
        ].join(' ')}
        style={{ color: ink }}
      >
        {s.title}
      </h2>
      {paragraphs.length > 1 ? (
        <div className="space-y-4 text-center max-w-sm">
          {paragraphs.map((p, i) => (
            <p key={i} className="text-sm leading-relaxed" style={{ color: muted }}>{p}</p>
          ))}
        </div>
      ) : s.body ? (
        <p className="text-sm leading-relaxed text-center max-w-sm" style={{ color: muted }}>{s.body}</p>
      ) : null}
      {s.cta && (
        <div className="mt-10 flex flex-col sm:flex-row gap-4 items-center">
          <Link href="/products" className="bg-ink text-[#F7F3EE] text-xs tracking-widest uppercase px-10 py-3 hover:bg-[#8C7D67] transition-colors">
            Ver Loja
          </Link>
          <Link href="/contactos" className="border border-ink text-ink text-xs tracking-widest uppercase px-10 py-3 hover:bg-ink hover:text-[#F7F3EE] transition-colors">
            Falar Connosco
          </Link>
        </div>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────

const FADE_OUT_MS = 320
const FADE_IN_MS = 420

export function AboutContent({
  copy = {},
}: {
  /** Per-slide Portuguese overrides from the backoffice, keyed by slide id. */
  copy?: Record<string, AboutSlideCopy>
}) {
  // Layouts, icons, lists and stats stay in code — only wording is editable.
  // Card overrides are matched by position against the ones defined above.
  const sections: SectionDef[] = SECTIONS.map((s) => {
    const o = copy[s.id]
    if (!o) return s
    return {
      ...s,
      label: o.label?.trim() || s.label,
      title: o.title?.trim() || s.title,
      body: o.body?.trim() || s.body,
      cards: s.cards?.map((card, i) => ({
        ...card,
        title: o.cards?.[i]?.title?.trim() || card.title,
        body: o.cards?.[i]?.body?.trim() || card.body,
      })),
    }
  })

  const [current, setCurrent] = useState(0)
  const [visible, setVisible] = useState(true)
  const busy = useRef(false)
  const touchStartY = useRef<number | null>(null)

  const goTo = useCallback((idx: number) => {
    if (busy.current) return
    const next = Math.max(0, Math.min(SECTIONS.length - 1, idx))
    if (next === current) return
    busy.current = true
    setVisible(false)
    setTimeout(() => {
      setCurrent(next)
      setVisible(true)
      setTimeout(() => { busy.current = false }, FADE_IN_MS)
    }, FADE_OUT_MS)
  }, [current])

  const advance = useCallback((dir: 1 | -1) => goTo(current + dir), [current, goTo])

  useEffect(() => {
    let last = 0
    function onWheel(e: WheelEvent) {
      e.preventDefault()
      const now = Date.now()
      if (now - last < FADE_OUT_MS + FADE_IN_MS + 100) return
      last = now
      advance(e.deltaY > 0 ? 1 : -1)
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => window.removeEventListener('wheel', onWheel)
  }, [advance])

  useEffect(() => {
    function onTouchStart(e: TouchEvent) { touchStartY.current = e.touches[0].clientY }
    function onTouchEnd(e: TouchEvent) {
      if (touchStartY.current === null) return
      const delta = touchStartY.current - e.changedTouches[0].clientY
      if (Math.abs(delta) < 50) return
      advance(delta > 0 ? 1 : -1)
      touchStartY.current = null
    }
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [advance])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') advance(1)
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') advance(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [advance])

  // Content comes from the merged array; the SECTIONS.length references
  // elsewhere are unaffected since map() preserves length.
  const s = sections[current]
  const progress = SECTIONS.length > 1 ? current / (SECTIONS.length - 1) : 0
  const isWide = s.layout === 'cards3' || s.layout === 'cards2' || s.layout === 'list' || s.layout === 'stat'

  return (
    <>
      <VineLeft progress={progress} />
      <VineRight progress={progress} />

      <div
        className="h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center relative select-none"
        style={{
          backgroundColor: s.bg,
          transition: `background-color ${FADE_OUT_MS}ms ease`,
          paddingLeft: isWide ? '2rem' : '2rem',
          paddingRight: isWide ? '2rem' : '2rem',
        }}
      >
        {/* Fading content wrapper */}
        <div
          className={isWide ? 'w-full flex justify-center' : 'flex flex-col items-center'}
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(10px)',
            transition: visible
              ? `opacity ${FADE_IN_MS}ms ease, transform ${FADE_IN_MS}ms ease`
              : `opacity ${FADE_OUT_MS}ms ease, transform ${FADE_OUT_MS}ms ease`,
          }}
        >
          <SlideContent s={s} />
        </div>

        {/* Scroll indicator */}
        {current < SECTIONS.length - 1 && (
          <div
            className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
            style={{ opacity: visible ? 1 : 0, transition: `opacity ${FADE_IN_MS}ms ease` }}
          >
            <p className={`text-[9px] tracking-[0.4em] uppercase ${s.dark ? 'text-[#A89880]/60' : 'text-[#A89880]/50'}`}>
              Faz scroll
            </p>
            <svg viewBox="0 0 10 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" className={`w-2.5 h-3.5 animate-bounce ${s.dark ? 'text-[#A89880]/60' : 'text-[#A89880]/50'}`} aria-hidden="true">
              <line x1="5" y1="0" x2="5" y2="10" />
              <polyline points="1,6 5,10 9,6" />
            </svg>
          </div>
        )}

        {/* Slide counter */}
        <div className={`absolute bottom-8 right-8 text-[9px] tracking-[0.25em] tabular-nums ${s.dark ? 'text-[#A89880]/50' : 'text-[#A89880]/40'}`}>
          {String(current + 1).padStart(2, '0')} / {String(SECTIONS.length).padStart(2, '0')}
        </div>

        {/* Tap zones (mobile) */}
        <button onClick={() => advance(-1)} disabled={current === 0} className="absolute left-0 top-0 h-full w-1/4 opacity-0 cursor-pointer disabled:cursor-default" aria-label="Anterior" />
        <button onClick={() => advance(1)} disabled={current === SECTIONS.length - 1} className="absolute right-0 top-0 h-full w-1/4 opacity-0 cursor-pointer disabled:cursor-default" aria-label="Próximo" />
      </div>
    </>
  )
}
