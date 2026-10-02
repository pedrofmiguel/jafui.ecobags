import type { Dictionary, Locale } from '@/lib/i18n/dictionaries'

/** One card inside a Sobre slide. Matched by position; icon stays in code. */
export interface AboutCardCopy {
  title?: string
  body?: string
}

/** Per-slide overrides for the Sobre page, keyed by the slide's `id`. */
export interface AboutSlideCopy {
  label?: string
  title?: string
  body?: string
  cards?: AboutCardCopy[]
  /** Photograph beside or behind this section. Empty falls back to the placeholder. */
  image?: string
  /** Only used by the gallery section, which shows several at once. */
  images?: string[]
  /**
   * Index-matched to `images`. The redesign rules a short line under each
   * photograph, then a small title and a paragraph, so a caption is two
   * fields rather than one string. An entry may be left blank: a photograph
   * with no caption simply renders without the rule.
   */
  captions?: { title?: string; body?: string }[]
}

/**
 * Editable site copy, stored as a single JSONB column on site_settings.
 *
 * A JSON blob rather than ~40 columns: fields can be added without a
 * migration, and the shape stays readable.
 *
 * Held per locale, so Portuguese and English are edited independently.
 * Empty strings count as "not set" and fall back to that locale's default.
 */
export interface HowItWorksStep {
  title: string
  body: string
}

/** The whole Como Funciona page. Steps are a list, so they can be added,
 *  removed or reordered — the timeline redraws itself around them. */
export interface HowItWorksCopy {
  eyebrow?: string
  title?: string
  intro?: string
  steps?: HowItWorksStep[]
  closingTitle?: string
  closing?: string
  cta?: string
}

/**
 * Copy is stored per locale. Rows written before English became editable
 * hold a bare SiteCopy, which normaliseCopy() reads as the Portuguese one —
 * so no migration is needed and nothing already written is lost.
 */
export interface LocalisedCopy {
  pt?: SiteCopy
  en?: SiteCopy
}

export function normaliseCopy(raw: unknown): LocalisedCopy {
  if (!raw || typeof raw !== 'object') return {}
  const o = raw as Record<string, unknown>
  // A fresh row is '{}' — don't invent an empty pt slice for it.
  if (Object.keys(o).length === 0) return {}
  if ('pt' in o || 'en' in o) return o as LocalisedCopy
  return { pt: o as SiteCopy }
}

/**
 * One panel of the front page hero.
 *
 * The band's colour is per slide rather than global: the designer's frames
 * show the same composition in sage, burnt orange, tan and blue, cycling.
 * Copy is optional so a slide can be a photograph and a colour alone.
 */
export interface HeroSlide {
  image?: string
  /** Hex for the band beside the photograph, e.g. '#8A9A6B'. */
  accent?: string
  eyebrow?: string
  body?: string
  /** Label and target for the slide's link, both optional. */
  ctaLabel?: string
  ctaHref?: string
}

export interface SiteCopy {
  /** Front page hero panels, in order. Empty falls back to a single plain one. */
  hero?: HeroSlide[]
  navShop?: string
  navAbout?: string
  navHowItWorks?: string
  navWhereToFind?: string
  navContact?: string
  navWishlist?: string
  heroEyebrow?: string
  heroTagline?: string
  heroTaglineSecond?: string
  footerTagline?: string
  productNote?: string
  contactReply?: string
  comingSoonTitle?: string
  comingSoonBody?: string
  comingSoonBodySecond?: string
  about?: Record<string, AboutSlideCopy>
  howItWorks?: HowItWorksCopy
}

export const HOW_IT_WORKS_DEFAULTS = {
  eyebrow: 'Atelier Já Fui',
  title: 'Como Funciona',
  intro:
    'No Atelier Já Fui, cada peça é única e irrepetível. Como trabalhamos com materiais de upcycling e stocks muito limitados, o nosso processo de venda é personalizado.',
  steps: [
    {
      title: 'Escolhe a tua peça',
      body: 'Adiciona os teus artigos favoritos ao carrinho e finaliza o pedido.',
    },
    {
      title: 'Estado Pendente',
      body: 'Neste momento, a tua encomenda ficará "Pendente". Não será feito qualquer pagamento imediato.',
    },
    {
      title: 'Validação Manual',
      body: 'Nós recebemos o teu pedido e verificamos fisicamente se a peça ainda está disponível no atelier, uma vez que também vendemos em mercados, eventos e outros pontos de venda.',
    },
    {
      title: 'Confirmação',
      body: 'Assim que validarmos o stock, enviamos-te um e-mail com os detalhes para pagamento e finalização do envio. Terás 48 horas para este processo.',
    },
  ] as HowItWorksStep[],
  closingTitle: 'Porquê este processo?',
  closing:
    'Desta forma, garantimos que cada peça chega às mãos certas sem margem para erro!',
  cta: 'Ver Loja',
}

/** The legacy hiw_* columns, before this page moved into the copy blob. */
export interface LegacyHowItWorks {
  hiw_intro?: string | null
  hiw_step1_title?: string | null
  hiw_step1_body?: string | null
  hiw_step2_title?: string | null
  hiw_step2_body?: string | null
  hiw_step3_title?: string | null
  hiw_step3_body?: string | null
  hiw_step4_title?: string | null
  hiw_step4_body?: string | null
  hiw_closing?: string | null
}

/**
 * Resolution order: the copy blob, then the old hiw_* columns (so anything
 * already written in Definições survives), then the built-in defaults.
 */
export function resolveHowItWorks(
  all: LocalisedCopy | null | undefined,
  locale: Locale = 'pt',
  legacy?: LegacyHowItWorks | null
): Required<Omit<HowItWorksCopy, 'steps'>> & { steps: HowItWorksStep[] } {
  const c = all?.[locale]?.howItWorks
  // The legacy hiw_* columns only ever held Portuguese.
  if (locale !== 'pt') legacy = null
  const d = HOW_IT_WORKS_DEFAULTS

  const legacySteps: HowItWorksStep[] = [
    { title: legacy?.hiw_step1_title ?? '', body: legacy?.hiw_step1_body ?? '' },
    { title: legacy?.hiw_step2_title ?? '', body: legacy?.hiw_step2_body ?? '' },
    { title: legacy?.hiw_step3_title ?? '', body: legacy?.hiw_step3_body ?? '' },
    { title: legacy?.hiw_step4_title ?? '', body: legacy?.hiw_step4_body ?? '' },
  ].map((s, i) => ({
    title: s.title.trim() || d.steps[i].title,
    body: s.body.trim() || d.steps[i].body,
  }))

  return {
    eyebrow: pick(c?.eyebrow, d.eyebrow),
    title: pick(c?.title, d.title),
    intro: pick(c?.intro, pick(legacy?.hiw_intro ?? undefined, d.intro)),
    steps: c?.steps && c.steps.length > 0 ? c.steps : legacySteps,
    closingTitle: pick(c?.closingTitle, d.closingTitle),
    closing: pick(c?.closing, pick(legacy?.hiw_closing ?? undefined, d.closing)),
    cta: pick(c?.cta, d.cta),
  }
}

/** Treats blank/whitespace overrides as unset. */
function pick(override: string | undefined, fallback: string): string {
  return override && override.trim() ? override : fallback
}

/**
 * Folds the client's edits for this locale into the dictionary. Anything
 * left blank falls back to the built-in translation.
 */
export function applyCopy(
  dict: Dictionary,
  locale: Locale,
  all: LocalisedCopy | null | undefined
): Dictionary {
  const copy = all?.[locale]
  if (!copy) return dict

  return {
    ...dict,
    nav: {
      ...dict.nav,
      shop: pick(copy.navShop, dict.nav.shop),
      about: pick(copy.navAbout, dict.nav.about),
      howItWorks: pick(copy.navHowItWorks, dict.nav.howItWorks),
      whereToFind: pick(copy.navWhereToFind, dict.nav.whereToFind),
      contact: pick(copy.navContact, dict.nav.contact),
      wishlist: pick(copy.navWishlist, dict.nav.wishlist),
    },
    home: {
      ...dict.home,
      eyebrow: pick(copy.heroEyebrow, dict.home.eyebrow),
      tagline: pick(copy.heroTagline, dict.home.tagline),
      taglineSecond: pick(copy.heroTaglineSecond, dict.home.taglineSecond),
    },
    footer: {
      ...dict.footer,
      tagline: pick(copy.footerTagline, dict.footer.tagline),
    },
    product: {
      ...dict.product,
      craftNote: pick(copy.productNote, dict.product.craftNote),
    },
    contact: {
      ...dict.contact,
      replyTime: pick(copy.contactReply, dict.contact.replyTime),
    },
    comingSoon: {
      ...dict.comingSoon,
      title: pick(copy.comingSoonTitle, dict.comingSoon.title),
      body: pick(copy.comingSoonBody, dict.comingSoon.body),
      bodySecond: pick(copy.comingSoonBodySecond, dict.comingSoon.bodySecond),
    },
  }
}

/** Sobre slide overrides for this locale, empty when none are set. */
export function aboutCopyFor(
  locale: Locale,
  all: LocalisedCopy | null | undefined
): Record<string, AboutSlideCopy> {
  return all?.[locale]?.about ?? {}
}

/**
 * The Sobre slides, in page order. Mirrors the SECTIONS array in
 * AboutContent — kept here so the backoffice can label each editor
 * without importing a client component.
 */
export const ABOUT_SLIDES: Array<{ id: string; name: string; hint?: string }> = [
  {
    id: 'intro',
    name: '1 — Abertura',
    hint: 'Nos títulos, o que estiver entre asteriscos aparece em itálico. Ex: "Damos uma nova vida aos *tecidos*"',
  },
  { id: 'essencia', name: '2 — A Nossa Essência' },
  { id: 'paixao', name: '3 — Paixão pela Transformação' },
  { id: 'tecidos', name: '4 — De onde vêm os tecidos?', hint: 'Três blocos de texto: título e descrição de cada um' },
  { id: 'unico', name: '5 — Único e Artesanal', hint: 'O número 100% não é editável' },
  { id: 'criamos', name: '6 — O Que Criamos', hint: 'A lista de produtos não é editável' },
  { id: 'filosofia', name: '7 — Desperdício Zero', hint: 'Dois blocos de texto: título e descrição de cada um' },
  { id: 'nome', name: '8 — Porquê "Já Fui"?' },
  { id: 'impacto', name: '9 — Impacto' },
  { id: 'marca', name: '10 — A marca no mundo', hint: 'Galeria de fotografias: mercados, pessoas a usar as peças' },
  { id: 'cta', name: '11 — Chamada final', hint: 'Os botões não são editáveis' },
]
