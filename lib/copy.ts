import type { MarketDay } from '@/lib/market-days'
import { LOCALES, type Dictionary, type Locale } from '@/lib/i18n/dictionaries'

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
  /**
   * The section's photographs, in page order. Shared by both languages, so
   * they are kept on the Portuguese slice only; see aboutCopyFor().
   */
  images?: string[]
  /**
   * Index-matched to `images`. The redesign rules a short line under each
   * photograph, then a small title and a paragraph, so a caption is two
   * fields rather than one string. An entry may be left blank: a photograph
   * with no caption simply renders without the rule.
   */
  captions?: { title?: string; body?: string }[]
  /**
   * O Que Criamos only: for each piece in the list, by position, the ids of
   * the Tipos de Produto (product_categories) its card opens the Loja on.
   * Ids rather than names, so renaming a type keeps the link. Shared by both
   * languages, so kept on the Portuguese slice like the photographs.
   */
  shopTypes?: string[][]
  /** O Que Criamos only: the pieces' names, by position. */
  items?: string[]
  /** Único e Artesanal only: the large figure ("100%"). */
  stat?: string
  /** Porquê "Já Fui"? only: who signs the text ("Atelier Já Fui"). */
  cite?: string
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

export interface SiteCopy {
  /**
   * Every interface text she has changed, keyed by its place in the
   * dictionary ("cart.title", "home.hero.cta") or, for the emails, in
   * EMAIL_TEXT_DEFAULTS ("email.greeting"). A blank entry means "not set".
   */
  text?: Record<string, string>
  /** @deprecated Before `text`. Read for what was saved under them; see LEGACY_TEXT. */
  navShop?: string
  /** @deprecated */
  navAbout?: string
  /** @deprecated */
  navHowItWorks?: string
  /** @deprecated */
  navWhereToFind?: string
  /** @deprecated */
  navContact?: string
  /** @deprecated */
  navWishlist?: string
  /** @deprecated */
  heroEyebrow?: string
  /** @deprecated */
  heroTagline?: string
  /** @deprecated */
  heroTaglineSecond?: string
  /** @deprecated */
  footerTagline?: string
  /** @deprecated */
  productNote?: string
  /** @deprecated */
  contactReply?: string
  /** @deprecated */
  comingSoonTitle?: string
  /** @deprecated */
  comingSoonBody?: string
  /** @deprecated */
  comingSoonBodySecond?: string
  about?: Record<string, AboutSlideCopy>
  howItWorks?: HowItWorksCopy
  /**
   * The front page's photographs, by place: the hero collage's pieces
   * (lib/home-photos.ts lists them). Shared by both languages, so kept on
   * the Portuguese slice.
   */
  home?: HomePhotosCopy
  /**
   * Onde Estamos' "Mercados do mês": the image she posts on Instagram each
   * month, uploaded in Localizações. Shared by both languages, so kept on
   * the Portuguese slice.
   */
  markets?: MarketsCopy
  /**
   * The markets a customer can collect an order at, chosen in the checkout
   * (lib/market-days.ts). Portuguese slice only, beside the month's image,
   * but saved on its own so changing the image never touches the list.
   */
  marketDays?: MarketDay[]
}

/** The month's markets image, with its size so the page keeps its place while it loads. */
export interface MarketsCopy {
  image?: string
  width?: number
  height?: number
}

/** Photograph addresses keyed by piece id ("rust"). */
export interface HomePhotosCopy {
  hero?: Record<string, string>
  /** The sentence's places, by slot name ("cortina"). No longer shown: they hold drawings since 29 Nov 2026. */
  slots?: Record<string, string>
}

/**
 * The fields Textos wrote before every text became editable, each with the
 * text it overrides. Still read, so nothing saved under them is lost; the
 * backoffice folds them into `text` when it opens (foldLegacyText) and saves
 * only that from then on.
 */
const LEGACY_TEXT: Record<string, string> = {
  navShop: 'nav.shop',
  navAbout: 'nav.about',
  navHowItWorks: 'nav.howItWorks',
  navWhereToFind: 'nav.whereToFind',
  navContact: 'nav.contact',
  navWishlist: 'nav.wishlist',
  heroEyebrow: 'home.eyebrow',
  heroTagline: 'home.tagline',
  heroTaglineSecond: 'home.taglineSecond',
  footerTagline: 'footer.tagline',
  productNote: 'product.craftNote',
  contactReply: 'contact.replyTime',
  comingSoonTitle: 'comingSoon.title',
  comingSoonBody: 'comingSoon.body',
  comingSoonBodySecond: 'comingSoon.bodySecond',
}

/**
 * Texts that are the same in both languages: where to find her (handles,
 * links, the address) and who sells (the legal pages' name, NIF and
 * address). Edited once, kept on the Portuguese slice, and read from there
 * in either language. The emails are not among them: each goes out in the
 * language its customer shopped in, so each language has its own.
 */
const SHARED_TEXT = ['social.', 'business.']

export function isSharedText(key: string): boolean {
  return SHARED_TEXT.some((prefix) => key.startsWith(prefix))
}

/** Every text override in effect in this language, keyed by its place in the dictionary. */
export function textOverrides(
  all: LocalisedCopy | null | undefined,
  locale: Locale
): Record<string, string> {
  const copy = (all?.[locale] ?? {}) as SiteCopy & Record<string, unknown>
  const out: Record<string, string> = {}
  const take = (key: string, value: unknown) => {
    if (typeof value === 'string' && value.trim()) out[key] = value
  }
  for (const [field, key] of Object.entries(LEGACY_TEXT)) take(key, copy[field])
  for (const [key, value] of Object.entries(copy.text ?? {})) if (!isSharedText(key)) take(key, value)
  for (const [key, value] of Object.entries(all?.pt?.text ?? {})) if (isSharedText(key)) take(key, value)
  return out
}

/** The text at a dotted path ("home.hero.title"), or undefined if there is none. */
export function textAt(source: object, key: string): string | undefined {
  let node: unknown = source
  for (const part of key.split('.')) {
    if (!node || typeof node !== 'object' || !Object.hasOwn(node, part)) return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' ? node : undefined
}

/**
 * Moves what was saved under the old named fields into `text`, unless `text`
 * already has its own value, and drops the old fields. For the backoffice,
 * so each text has one field and one place it is saved.
 */
export function foldLegacyText(copy: LocalisedCopy): LocalisedCopy {
  const next: LocalisedCopy = { ...copy }
  for (const locale of ['pt', 'en'] as const) {
    const slice = copy[locale]
    if (!slice) continue
    const rest: Record<string, unknown> = { ...slice }
    const text = { ...slice.text }
    for (const [field, key] of Object.entries(LEGACY_TEXT)) {
      const value = rest[field]
      if (typeof value === 'string' && value.trim() && text[key] === undefined) text[key] = value
      delete rest[field]
    }
    next[locale] = { ...(rest as SiteCopy), text }
  }
  return next
}

/** What one Textos subpage edits, and so all it may write back. */
export interface CopyOwnership {
  /** Interface texts, by key. A shared one (isSharedText) lives on the Portuguese slice only. */
  text: string[]
  /** Sobre's sections. */
  about?: boolean
  /** Como Funciona. */
  howItWorks?: boolean
  /** The front page's photographs (Portuguese slice only). */
  home?: boolean
  /** Onde Estamos' markets of the month image (Portuguese slice only). */
  markets?: boolean
  /** The markets to collect at, Localizações (Portuguese slice only). */
  marketDays?: boolean
}

/**
 * What one Textos subpage saves: the latest saved copy with only that
 * subpage's part replaced by its edits. Whatever another subpage saved
 * meanwhile, in another tab, is kept. A text left blank is removed, which
 * brings its original back.
 */
export function mergeOwnedCopy(base: LocalisedCopy, edited: LocalisedCopy, owned: CopyOwnership): LocalisedCopy {
  const out: LocalisedCopy = { ...base }
  for (const locale of LOCALES) {
    const from = edited[locale] ?? {}
    const slice: SiteCopy = { ...base[locale] }
    const text = { ...slice.text }
    for (const key of owned.text) {
      if (isSharedText(key) && locale !== 'pt') continue
      const value = from.text?.[key]
      if (typeof value === 'string' && value.trim()) text[key] = value
      else delete text[key]
    }
    slice.text = text
    if (owned.about) slice.about = from.about
    if (owned.howItWorks) slice.howItWorks = from.howItWorks
    if (owned.home && locale === 'pt') slice.home = from.home
    if (owned.markets && locale === 'pt') slice.markets = from.markets
    if (owned.marketDays && locale === 'pt') slice.marketDays = from.marketDays
    out[locale] = slice
  }
  return out
}

export const HOW_IT_WORKS_DEFAULTS = {
  eyebrow: 'Atelier Já Fui',
  title: 'Como funciona',
  intro:
    'No Atelier Já Fui, cada peça é única e irrepetível. Como trabalhamos com materiais de upcycling e stocks muito limitados, o nosso processo de venda é personalizado.',
  steps: [
    {
      title: 'Escolhe a tua peça',
      body: 'Adiciona os teus artigos favoritos ao cesto e finaliza o pedido.',
    },
    {
      title: 'Estado pendente',
      body: 'Neste momento, a tua encomenda ficará "Pendente". Não será feito qualquer pagamento imediato.',
    },
    {
      title: 'Validação manual',
      body: 'Nós recebemos o teu pedido e verificamos fisicamente se a peça ainda está disponível no atelier, uma vez que também vendemos em mercados, eventos e outros pontos de venda.',
    },
    {
      title: 'Confirmação',
      body: 'Assim que validarmos o stock, enviamos-te um e-mail com os detalhes para pagamento e finalização do envio. Terás 24 horas para este processo.',
    },
  ] as HowItWorksStep[],
  closingTitle: 'Porquê este processo?',
  closing:
    'Desta forma, garantimos que cada peça chega às mãos certas sem margem para erro!',
  cta: 'Ver a loja',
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
 * left blank falls back to the built-in translation. Only a text the
 * dictionary already has can be replaced, so a stale or mistyped key in the
 * saved copy changes nothing.
 */
export function applyCopy(
  dict: Dictionary,
  locale: Locale,
  all: LocalisedCopy | null | undefined
): Dictionary {
  const overrides = Object.entries(textOverrides(all, locale))
  if (overrides.length === 0) return dict

  const out = structuredClone(dict)
  for (const [key, value] of overrides) {
    const parts = key.split('.')
    const leaf = parts.pop()!
    let node: unknown = out
    for (const part of parts) {
      node = node && typeof node === 'object' && Object.hasOwn(node, part)
        ? (node as Record<string, unknown>)[part]
        : undefined
    }
    if (node && typeof node === 'object' && Object.hasOwn(node, leaf)) {
      const parent = node as Record<string, unknown>
      if (typeof parent[leaf] === 'string') parent[leaf] = value
    }
  }
  return out
}

/**
 * Sobre slide overrides for this locale, empty when none are set.
 *
 * Photographs are uploaded once and shown in both languages; only their
 * captions are translated. English borrows the Portuguese photographs, and a
 * caption left blank in English borrows the Portuguese one, the way every
 * untranslated field on Sobre shows the Portuguese text. A slide that still
 * holds photographs of its own, from before they were shared, keeps them.
 * The O Que Criamos links to the Loja are shared the same way.
 */
export function aboutCopyFor(
  locale: Locale,
  all: LocalisedCopy | null | undefined
): Record<string, AboutSlideCopy> {
  const own = all?.[locale]?.about ?? {}
  if (locale === 'pt') return own

  const merged = { ...own }
  for (const [id, source] of Object.entries(all?.pt?.about ?? {})) {
    let slide = own[id] ?? {}
    if (source.shopTypes?.length) slide = { ...slide, shopTypes: source.shopTypes }
    if (!slide.images?.length && source.images?.length) {
      slide = {
        ...slide,
        images: source.images,
        captions: source.images.map((_, i) => ({
          title: pick(slide.captions?.[i]?.title, source.captions?.[i]?.title ?? ''),
          body: pick(slide.captions?.[i]?.body, source.captions?.[i]?.body ?? ''),
        })),
      }
    }
    merged[id] = slide
  }
  return merged
}

/**
 * Moves Sobre photographs onto the Portuguese slice, where the backoffice
 * keeps them for both languages. For about a week they were saved under
 * whichever tab was open, so an English-only upload is carried across rather
 * than lost; English copies are dropped where Portuguese has its own.
 */
export function shareAboutPhotos(copy: LocalisedCopy): LocalisedCopy {
  const en = copy.en?.about
  if (!en) return copy

  const pt = { ...copy.pt?.about }
  const enWithout: Record<string, AboutSlideCopy> = {}
  for (const [id, { images, ...rest }] of Object.entries(en)) {
    if (images?.length && !pt[id]?.images?.length) pt[id] = { ...pt[id], images }
    enWithout[id] = rest
  }
  return {
    ...copy,
    pt: { ...copy.pt, about: pt },
    en: { ...copy.en, about: enWithout },
  }
}

/**
 * The Sobre slides, in page order. Mirrors the SECTIONS array in
 * AboutContent — kept here so the backoffice can label each editor
 * without importing a client component.
 */
export const ABOUT_SLIDES: Array<{ id: string; name: string; hint?: string }> = [
  {
    id: 'essencia',
    name: '1. A Nossa Essência',
    hint: 'As fotografias passam numa galeria com setas. Nos títulos, o que estiver entre asteriscos aparece a negrito. Ex: "A Nossa *Essência*"',
  },
  { id: 'tecidos', name: '2. De onde vêm os tecidos?', hint: 'Três colunas: título e descrição de cada uma' },
  {
    id: 'unico',
    name: '3. Único e Artesanal',
    hint: 'O título aparece por baixo do número grande, e o texto ao lado.',
  },
  { id: 'filosofia', name: '4. Filosofia Desperdício Zero', hint: 'O título da secção e um bloco de texto, sem título próprio.' },
  {
    id: 'nome',
    name: '5. Porquê "Já Fui"?',
    hint: 'O título em cima, o texto por baixo, assinado «Atelier Já Fui», e uma fotografia ao lado.',
  },
  {
    id: 'criamos',
    name: '6. O Que Criamos',
    hint: 'O título aparece à esquerda e as 12 peças à direita, quatro por linha.',
  },
]
