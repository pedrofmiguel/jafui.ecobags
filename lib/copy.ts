import type { Dictionary, Locale } from '@/lib/i18n/dictionaries'

/** Per-slide overrides for the Sobre page, keyed by the slide's `id`. */
export interface AboutSlideCopy {
  label?: string
  title?: string
  body?: string
}

/**
 * Editable site copy, stored as a single JSONB column on site_settings.
 *
 * A JSON blob rather than ~40 columns: fields can be added without a
 * migration, and the shape stays readable.
 *
 * Overrides apply to PORTUGUESE ONLY. English always comes from the
 * translation dictionary, so the client never has to write copy twice.
 * Empty strings count as "not set" and fall back to the default.
 */
export interface SiteCopy {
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
}

/** Treats blank/whitespace overrides as unset. */
function pick(override: string | undefined, fallback: string): string {
  return override && override.trim() ? override : fallback
}

/**
 * Folds the client's edits into the dictionary. Returns the dictionary
 * untouched for any locale other than Portuguese.
 */
export function applyCopy(
  dict: Dictionary,
  locale: Locale,
  copy: SiteCopy | null | undefined
): Dictionary {
  if (locale !== 'pt' || !copy) return dict

  return {
    ...dict,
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

/** Overrides for one Sobre slide, or empty when the locale isn't Portuguese. */
export function aboutCopyFor(
  locale: Locale,
  copy: SiteCopy | null | undefined
): Record<string, AboutSlideCopy> {
  if (locale !== 'pt' || !copy?.about) return {}
  return copy.about
}

/**
 * The Sobre slides, in page order. Mirrors the SECTIONS array in
 * AboutContent — kept here so the backoffice can label each editor
 * without importing a client component.
 */
export const ABOUT_SLIDES: Array<{ id: string; name: string; hint?: string }> = [
  { id: 'intro', name: '1 — Abertura', hint: 'Sem corpo de texto' },
  { id: 'essencia', name: '2 — A Nossa Essência' },
  { id: 'paixao', name: '3 — Paixão pela Transformação' },
  { id: 'tecidos', name: '4 — De onde vêm os tecidos?', hint: 'Os 3 cartões não são editáveis' },
  { id: 'unico', name: '5 — Único e Artesanal', hint: 'O número 100% não é editável' },
  { id: 'criamos', name: '6 — O Que Criamos', hint: 'A lista de produtos não é editável' },
  { id: 'filosofia', name: '7 — Desperdício Zero', hint: 'Os 2 cartões não são editáveis' },
  { id: 'nome', name: '8 — Porquê "Já Fui"?' },
  { id: 'impacto', name: '9 — Impacto' },
  { id: 'cta', name: '10 — Chamada final', hint: 'Os botões não são editáveis' },
]
