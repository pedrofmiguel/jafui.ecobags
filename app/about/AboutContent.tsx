'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useIsMounted } from '@/lib/hooks/useIsMounted'
import type { AboutSlideCopy } from '@/lib/copy'

// ─── Types ───────────────────────────────────────────────────

type Layout = 'patchwork' | 'bleed' | 'statement' | 'gallery' | 'cta'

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
  /** Small underlined link under the heading, rather than a button. */
  linkLabel?: string
  linkHref?: string
  cards?: CardDef[]
  items?: string[]
  stat?: string
  image?: string
  images?: string[]
  /** Puts the photograph on the right instead of the left. */
  flip?: boolean
}

// ─── Placeholder photography ─────────────────────────────────

/**
 * TEMPORARY stand-ins so the composition can be judged before the real
 * photographs exist. picsum.photos is a third-party placeholder service —
 * every one of these is meant to be replaced with an actual atelier photo.
 */
const stock = (seed: string, w = 1400, h = 1700) =>
  `https://picsum.photos/seed/jafui-${seed}/${w}/${h}`

// ─── Data ────────────────────────────────────────────────────

/**
 * Exported so the backoffice can show the current wording as placeholders.
 *
 * Asterisks in a title become italic: "A Nossa *Essência*" sets the second
 * word in the display serif's italic. That two-tone heading is the house
 * style, and it survives editing because it lives in the text itself.
 */
export const SECTIONS: SectionDef[] = [
  {
    id: 'intro',
    layout: 'patchwork',
    label: 'Atelier Já Fui',
    title: 'Damos uma nova vida\naos *tecidos*',
    body: 'Malas, mochilas e acessórios feitos à mão no Porto, a partir de tecidos que já tiveram outra vida.',
    // Twelve swatches around a 3x2 type block on a 6x3 grid. Smaller tiles
    // read as a quilt; larger ones just read as a photo grid.
    images: [
      stock('sw-1', 600, 600),
      stock('sw-2', 600, 600),
      stock('sw-3', 600, 600),
      stock('sw-4', 600, 600),
      stock('sw-5', 600, 600),
      stock('sw-6', 600, 600),
      stock('sw-7', 600, 600),
      stock('sw-8', 600, 600),
      stock('sw-9', 600, 600),
      stock('sw-10', 600, 600),
      stock('sw-11', 600, 600),
      stock('sw-12', 600, 600),
    ],
  },
  {
    id: 'essencia',
    layout: 'bleed',
    label: 'A Nossa Essência',
    title: 'A Nossa *Essência*',
    body: 'Transformamos o que seria lixo em tesouros únicos com história e design próprio.\n\nCada peça carrega a memória do tecido de onde veio — um sofá, uma cortina, um lençol — e ganha uma função nova.',
    image: stock('essencia'),
  },
  {
    id: 'paixao',
    layout: 'bleed',
    flip: true,
    label: 'O Início',
    title: 'Paixão pela *Transformação*',
    body: 'Este projeto partiu da paixão pela costura e do desejo de transformar, reaproveitar e reutilizar o desperdício que existe na indústria têxtil.\n\nNo nosso atelier, os retalhos de cortinas, sofás, lençóis, entre outros, ganham uma nova história e um novo propósito.',
    image: stock('costura', 1400, 1750),
  },
  {
    id: 'tecidos',
    layout: 'bleed',
    label: 'Os Materiais',
    title: 'De onde vêm\nos *tecidos*?',
    image: stock('tecidos', 1400, 1750),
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
    layout: 'bleed',
    flip: true,
    label: 'Cada Peça',
    title: 'Único e *Artesanal*',
    stat: '100%',
    body: 'Cada peça é absolutamente única. Não há duas iguais porque trabalhamos com o que vai aparecendo, materiais com memórias, misturados com o nosso toque e design pessoal.',
    image: stock('unico', 1400, 1750),
  },
  {
    id: 'criamos',
    layout: 'bleed',
    label: 'O Que Criamos',
    title: 'O Que *Criamos*',
    linkLabel: 'Ver a loja',
    linkHref: '/products',
    image: stock('pecas', 1400, 1750),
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
    layout: 'statement',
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
    label: 'Porquê Já Fui',
    title: 'Porquê *"Já Fui"*?',
    body: 'Queremos dar uma nova vida a tecidos que já foram outras coisas. Já fui cortina, já fui sofá... agora sou parte do teu dia a dia.',
  },
  {
    id: 'impacto',
    layout: 'bleed',
    flip: true,
    label: 'Impacto',
    title: 'Impacto na\n*Economia Circular*',
    body: 'O nosso objetivo é reduzir drasticamente o desperdício têxtil, transformando excedentes em valor e promovendo um consumo consciente.',
    image: stock('impacto', 1400, 1750),
  },
  {
    id: 'marca',
    layout: 'gallery',
    label: 'A Marca',
    title: 'A Já Fui *no mundo*',
    body: 'Mercados, feiras e as pessoas que levam estas peças consigo.',
    images: [
      stock('mercado-1', 1200, 1400),
      stock('pessoas-1', 1200, 1400),
      stock('feira-1', 1200, 1400),
      stock('pessoas-2', 1200, 1400),
    ],
  },
  {
    id: 'cta',
    layout: 'cta',
    label: 'Porto, Portugal',
    title: 'Vamos dar uma\n*nova vida*?',
    body: 'Visita-nos e dá uma nova história a estas peças!',
  },
]

// ─── Palette ─────────────────────────────────────────────────

const PAPER = '#F9F6F1'
const INK = '#2C2416'
const MUTED = '#6F6353'
const RULE = 'rgba(112,99,83,0.3)'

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
  lift = 24,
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

// ─── Type ────────────────────────────────────────────────────

/** Renders *asterisked* runs in the display serif's italic. */
function Accent({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean)
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('*') && part.endsWith('*') ? (
          <em key={i} className="italic font-normal">{part.slice(1, -1)}</em>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

function Eyebrow({ children, tone = MUTED }: { children: React.ReactNode; tone?: string }) {
  return (
    <p className="font-sans text-[10px] tracking-[0.3em] uppercase mb-5" style={{ color: tone }}>
      {children}
    </p>
  )
}

function Display({ text, className = '', tone = INK }: { text: string; className?: string; tone?: string }) {
  return (
    <h2
      className={`font-display font-light whitespace-pre-line leading-[1.08] tracking-[-0.005em] text-balance ${className}`}
      style={{ color: tone }}
    >
      <Accent text={text} />
    </h2>
  )
}

function Prose({ text, tone = MUTED, className = '' }: { text?: string; tone?: string; className?: string }) {
  if (!text) return null
  return (
    <>
      {text.split('\n\n').filter(Boolean).map((p, i) => (
        <p
          key={i}
          className={`font-serif text-[17px] leading-[1.7] mb-5 last:mb-0 ${className}`}
          style={{ color: tone }}
        >
          {p}
        </p>
      ))}
    </>
  )
}

/** The reference's call to action: small, wide-tracked, underlined. Not a button. */
function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group font-sans inline-block text-[10px] tracking-[0.28em] uppercase pb-1 mt-6 relative"
      style={{ color: INK }}
    >
      {children}
      <span
        aria-hidden
        className="absolute left-0 bottom-0 h-px w-full origin-right bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none group-hover:scale-x-0"
      />
    </Link>
  )
}

function Photo({ src, priority = false }: { src: string; priority?: boolean }) {
  return (
    <Image
      src={src}
      alt=""
      fill
      priority={priority}
      className="object-cover"
      sizes="(max-width: 768px) 100vw, 50vw"
    />
  )
}

// ─── Sections ────────────────────────────────────────────────

function Patchwork({ s }: { s: SectionDef }) {
  // useSyncExternalStore under the hood, so the reveal starts on mount
  // without setting state from an effect body.
  const mounted = useIsMounted()
  const tiles = s.images ?? []

  return (
    <section id={s.id} className="grid grid-cols-3 md:grid-cols-6">
      {/* The type is a cell of the quilt, lower-left, so swatches wrap around
          it rather than sitting under a banner. */}
      <div
        className="col-span-3 md:row-span-2 md:col-start-1 md:row-start-2 flex items-center px-6 md:px-8 lg:px-10 py-12 md:py-8"
        style={{ backgroundColor: PAPER }}
      >
        <div>
          {s.label && <Eyebrow>{s.label}</Eyebrow>}
          <Display text={s.title} className="text-[2.1rem] md:text-[2.9rem] mb-5" />
          <Prose text={s.body} className="text-[16px]" />
        </div>
      </div>

      {tiles.map((src, i) => (
        <div
          key={src}
          className="relative aspect-square overflow-hidden bg-[#E3D8C8] transition-opacity duration-[600ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          style={{ opacity: mounted ? 1 : 0, transitionDelay: mounted ? i * 22 + 'ms' : '0ms' }}
        >
          {/* The settle runs on the image inside a clipped cell. Scaling the
              cell itself would open gaps between tiles mid-animation. */}
          <Image
            src={src}
            alt=""
            fill
            priority={i < 6}
            sizes="(max-width: 768px) 33vw, 17vw"
            className="object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
            style={{ transform: mounted ? 'none' : 'scale(1.06)', transitionDelay: mounted ? i * 22 + 'ms' : '0ms' }}
          />
        </div>
      ))}
    </section>
  )
}

function Section({ s }: { s: SectionDef }) {
  // ── Opening: wide photograph with the statement sitting on it ──
  // The brand makes one thing out of fabric fragments, so the page opens as a
  // quilt rather than one big photograph. It also means no single image has to
  // carry the page.
  if (s.layout === 'patchwork') {
    return <Patchwork s={s} />
  }

  // A breath between the photographs.
  if (s.layout === 'statement') {
    return (
      <section id={s.id} className="py-28 md:py-44 px-6">
        <div className="max-w-5xl mx-auto">
          <Reveal className="text-center max-w-2xl mx-auto">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Display text={s.title} className="text-[2.2rem] md:text-[3.5rem] mb-7" />
            <Prose text={s.body} className="text-[18px]" />
          </Reveal>

          {s.cards && (
            <div className="grid md:grid-cols-2 gap-x-16 gap-y-12 mt-20 max-w-3xl mx-auto">
              {s.cards.map((card, i) => (
                <Reveal key={card.title} delay={i * 50}>
                  <div className="pt-5" style={{ borderTop: `1px solid ${RULE}` }}>
                    <p className="font-sans text-[10px] tracking-[0.28em] uppercase mb-3" style={{ color: INK }}>
                      {card.title}
                    </p>
                    <Prose text={card.body} className="text-[16px]" />
                  </div>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>
    )
  }

  // ── Gallery: full-bleed pairs, no gutters between them ──
  if (s.layout === 'gallery') {
    const imgs = s.images ?? []
    return (
      <section id={s.id}>
        <div className="py-24 md:py-32 px-6">
          <Reveal className="max-w-2xl mx-auto text-center">
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Display text={s.title} className="text-[2.2rem] md:text-[3.25rem] mb-6" />
            <Prose text={s.body} />
          </Reveal>
        </div>
        <div className="grid grid-cols-2">
          {imgs.map((src, i) => (
            <Reveal key={src} delay={(i % 2) * 60} className="relative min-h-[46vw] md:min-h-[38vw]">
              <Photo src={src} />
            </Reveal>
          ))}
        </div>
      </section>
    )
  }

  // ── Closing ──
  if (s.layout === 'cta') {
    return (
      <section id={s.id} className="py-28 md:py-44 px-6">
        <Reveal className="max-w-xl mx-auto text-center">
          {s.label && <Eyebrow>{s.label}</Eyebrow>}
          <Display text={s.title} className="text-[2.4rem] md:text-[3.5rem] mb-6" />
          <Prose text={s.body} />
          <div className="flex flex-col sm:flex-row gap-10 items-center justify-center mt-2">
            <MoreLink href="/products">Ver a loja</MoreLink>
            <MoreLink href="/contactos">Falar connosco</MoreLink>
          </div>
        </Reveal>
      </section>
    )
  }

  // ── Bleed: photograph hard against the words, no gutter between them ──
  return (
    <section id={s.id} className="grid md:grid-cols-12 items-stretch">
      <div
        className={`md:col-span-6 relative min-h-[70vw] md:min-h-[42vw] ${
          s.flip ? 'md:order-2' : 'md:order-1'
        }`}
      >
        {s.image && <Photo src={s.image} />}
      </div>

      <div
        className={`md:col-span-6 flex items-center px-6 md:px-12 lg:px-20 py-20 md:py-28 ${
          s.flip ? 'md:order-1' : 'md:order-2'
        }`}
      >
        <div className="grid md:grid-cols-2 gap-x-10 gap-y-8 w-full">
          <Reveal>
            {s.label && <Eyebrow>{s.label}</Eyebrow>}
            <Display text={s.title} className="text-[2rem] md:text-[2.6rem]" />
            {s.linkLabel && s.linkHref && <MoreLink href={s.linkHref}>{s.linkLabel}</MoreLink>}
          </Reveal>

          <Reveal delay={60}>
            {s.stat && (
              <p
                className="font-display font-light text-[3.5rem] md:text-[4.5rem] leading-none tracking-[-0.02em] mb-5"
                style={{ color: INK }}
              >
                {s.stat}
              </p>
            )}

            <Prose text={s.body} />

            {s.cards && (
              <div className="space-y-7">
                {s.cards.map((card) => (
                  <div key={card.title} className="pt-4" style={{ borderTop: `1px solid ${RULE}` }}>
                    <p className="font-sans text-[10px] tracking-[0.28em] uppercase mb-2" style={{ color: INK }}>
                      {card.title}
                    </p>
                    <Prose text={card.body} className="text-[16px]" />
                  </div>
                ))}
              </div>
            )}

            {s.items && (
              <ul className="space-y-2">
                {s.items.map((item) => (
                  <li
                    key={item}
                    className="font-serif text-[16px] pb-2"
                    style={{ color: MUTED, borderBottom: `1px solid ${RULE}` }}
                  >
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </div>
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
