'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Link from 'next/link'

interface SectionDef {
  id: string
  bg: string
  dark?: boolean
  label?: string
  title: string
  body: string
  cta?: boolean
}

const SECTIONS: SectionDef[] = [
  {
    id: 'missao',
    bg: '#F7F3EE',
    label: 'A nossa missão',
    title: 'Damos nova vida\na tecidos que\no mundo esqueceu',
    body: 'Não acreditamos em lixo, acreditamos em potencial. Trabalhamos em parceria com a indústria têxtil para resgatar sobras de tecidos de sofás, cortinas, tapetes e até toalhas que já não servem o seu propósito original.',
  },
  {
    id: 'historia',
    bg: '#EDE5D8',
    label: 'Como começou',
    title: 'Uma ideia simples\nque mudou tudo',
    body: 'Os retalhos das peças maiores transformam-se em acessórios mais pequenos, garantindo que nada se perde e tudo se reinventa. Aqui, a economia circular não é apenas um conceito, é o que guia as nossas mãos todos os dias.',
  },
  {
    id: 'tecidos',
    bg: '#F7F3EE',
    label: 'Os materiais',
    title: 'Sofás. Cortinas.\nColchas com história.',
    body: 'Aquela mochila pode ter sido uma cortina elegante. O forro da tua mala pode ter sido um lençol de alta qualidade. A tua bolsa é o resultado de uma combinação única de cores e texturas que nunca se irá repetir.',
  },
  {
    id: 'maos',
    bg: '#EDE5D8',
    label: 'Artesanato',
    title: 'Cortado e cosido\nà mão, no Porto',
    body: 'Sem máquinas industriais, sem produção em massa. Apenas mãos, agulha e dedicação, e o Porto como cenário.',
  },
  {
    id: 'unico',
    bg: '#F7F3EE',
    label: 'Cada peça',
    title: 'Nunca haverá\nduas iguais',
    body: 'Porque trabalhamos com o que a indústria nos entrega, a exclusividade é a nossa regra de ouro. No Atelier Já Fui, não existem duas peças iguais.',
  },
  {
    id: 'criamos',
    bg: '#EDE5D8',
    label: 'O que criamos',
    title: 'Malas. Mochilas.\nAcessórios.',
    body: 'Peças funcionais, ousadas e cheias de personalidade. Feitas para serem usadas todos os dias.',
  },
  {
    id: 'nome',
    bg: '#2C2416',
    dark: true,
    label: 'Porquê Já Fui',
    title: '"Já fui um sofá.\nJá fui uma cortina.\nAgora sou tua."',
    body: 'O nome é a nossa promessa. Queremos dar uma nova vida a tecidos que já foram outras coisas, carregando a memória do passado para um design contemporâneo e consciente.',
  },
  {
    id: 'sustentavel',
    bg: '#F7F3EE',
    label: 'Impacto',
    title: 'Moda ousada\ne sustentável',
    body: 'Ao escolheres uma peça nossa, não estás apenas a comprar um acessório. Estás a contribuir para um consumo mais sustentável e a reduzir o desperdício têxtil.',
  },
  {
    id: 'cta',
    bg: '#EDE5D8',
    cta: true,
    label: 'Porto, Portugal',
    title: 'Encontra a\ntua peça única',
    body: 'Cada visita à loja é uma surpresa. Nunca sabes o que vai estar disponível.',
  },
]

// ─── Bag icon ────────────────────────────────────────────────

function BagIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Handle */}
      <path d="M5 8 C5 2 15 2 15 8" />
      {/* Body */}
      <path d="M2 8 L1 20 L19 20 L18 8 Z" />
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

// ─── Vine components ─────────────────────────────────────────

function VineLeft({ progress }: { progress: number }) {
  const offset = STEM_LENGTH * (1 - progress)
  return (
    <div className="fixed left-0 top-14 h-[calc(100vh-3.5rem)] w-[72px] pointer-events-none hidden md:block z-[5] overflow-hidden">
      <svg viewBox="0 0 70 1000" preserveAspectRatio="xMidYMid meet" className="w-full h-full overflow-visible">
        <path
          d={LEFT_STEM}
          fill="none"
          stroke="#A89880"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={STEM_LENGTH}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.25, 0.46, 0.45, 0.94)' }}
        />
        {LEFT_LEAVES.map((leaf, i) => (
          <path
            key={i}
            d={leaf.d}
            fill="#A89880"
            fillOpacity={0.18}
            stroke="#A89880"
            strokeWidth="0.8"
            strokeLinecap="round"
            opacity={progress >= leaf.at ? 1 : 0}
            style={{ transition: 'opacity 0.7s ease-in-out' }}
          />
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
        <path
          d={RIGHT_STEM}
          fill="none"
          stroke="#A89880"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={STEM_LENGTH}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.25, 0.46, 0.45, 0.94)' }}
        />
        {RIGHT_LEAVES.map((leaf, i) => (
          <path
            key={i}
            d={leaf.d}
            fill="#A89880"
            fillOpacity={0.18}
            stroke="#A89880"
            strokeWidth="0.8"
            strokeLinecap="round"
            opacity={progress >= leaf.at ? 1 : 0}
            style={{ transition: 'opacity 0.7s ease-in-out' }}
          />
        ))}
      </svg>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────

const FADE_OUT_MS = 320
const FADE_IN_MS = 420

export function AboutContent() {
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
      setTimeout(() => {
        busy.current = false
      }, FADE_IN_MS)
    }, FADE_OUT_MS)
  }, [current])

  const advance = useCallback((dir: 1 | -1) => goTo(current + dir), [current, goTo])

  // Wheel — one section per gesture, debounced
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

  // Touch swipe
  useEffect(() => {
    function onTouchStart(e: TouchEvent) {
      touchStartY.current = e.touches[0].clientY
    }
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

  // Keyboard
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') advance(1)
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') advance(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [advance])

  const s = SECTIONS[current]
  const progress = SECTIONS.length > 1 ? current / (SECTIONS.length - 1) : 0

  return (
    <>
      <VineLeft progress={progress} />
      <VineRight progress={progress} />

      <div
        className="h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center px-8 md:px-36 relative select-none"
        style={{
          backgroundColor: s.bg,
          transition: `background-color ${FADE_OUT_MS}ms ease`,
        }}
      >
        {/* Fading content wrapper */}
        <div
          className="flex flex-col items-center"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(10px)',
            transition: visible
              ? `opacity ${FADE_IN_MS}ms ease, transform ${FADE_IN_MS}ms ease`
              : `opacity ${FADE_OUT_MS}ms ease, transform ${FADE_OUT_MS}ms ease`,
          }}
        >
          {s.label && (
            <p className="text-[10px] tracking-[0.4em] uppercase mb-4 text-[#8C7D67]">
              {s.label}
            </p>
          )}

          <h2
            className={[
              'whitespace-pre-line text-center leading-tight mb-6',
              s.dark
                ? 'text-2xl md:text-3xl font-light tracking-wide italic'
                : 'text-3xl md:text-4xl font-light tracking-[0.08em]',
            ].join(' ')}
            style={{ color: s.dark ? '#F7F3EE' : '#2C2416' }}
          >
            {s.title}
          </h2>

          <p
            className="text-sm leading-relaxed text-center max-w-sm"
            style={{ color: s.dark ? '#A89880' : '#8C7D67' }}
          >
            {s.body}
          </p>

          {s.cta && (
            <div className="mt-10 flex flex-col sm:flex-row gap-4 items-center">
              <Link
                href="/"
                className="bg-ink text-[#F7F3EE] text-xs tracking-widest uppercase px-10 py-3 hover:bg-[#8C7D67] transition-colors"
              >
                Ver Loja
              </Link>
              <Link
                href="/contactos"
                className="border border-ink text-ink text-xs tracking-widest uppercase px-10 py-3 hover:bg-ink hover:text-[#F7F3EE] transition-colors"
              >
                Falar Connosco
              </Link>
            </div>
          )}
        </div>

        {/* Scroll indicator — bag icon, all slides except last */}
        {current < SECTIONS.length - 1 && (
          <div
            className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
            style={{
              opacity: visible ? 1 : 0,
              transition: `opacity ${FADE_IN_MS}ms ease`,
            }}
          >
            <p className={`text-[9px] tracking-[0.4em] uppercase ${s.dark ? 'text-[#A89880]/60' : 'text-[#A89880]/50'}`}>
              Faz scroll
            </p>
            <svg
              viewBox="0 0 10 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`w-2.5 h-3.5 animate-bounce ${s.dark ? 'text-[#A89880]/60' : 'text-[#A89880]/50'}`}
              aria-hidden="true"
            >
              <line x1="5" y1="0" x2="5" y2="10" />
              <polyline points="1,6 5,10 9,6" />
            </svg>
          </div>
        )}

        {/* Slide counter */}
        <div className={`absolute bottom-8 right-8 text-[9px] tracking-[0.25em] tabular-nums ${s.dark ? 'text-[#A89880]/50' : 'text-[#A89880]/40'}`}>
          {String(current + 1).padStart(2, '0')} / {String(SECTIONS.length).padStart(2, '0')}
        </div>

        {/* Prev / next tap zones (mobile) */}
        <button
          onClick={() => advance(-1)}
          disabled={current === 0}
          className="absolute left-0 top-0 h-full w-1/3 opacity-0 cursor-pointer disabled:cursor-default"
          aria-label="Anterior"
        />
        <button
          onClick={() => advance(1)}
          disabled={current === SECTIONS.length - 1}
          className="absolute right-0 top-0 h-full w-1/3 opacity-0 cursor-pointer disabled:cursor-default"
          aria-label="Próximo"
        />
      </div>
    </>
  )
}
