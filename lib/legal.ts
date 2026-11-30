import type { Dictionary } from '@/lib/i18n/dictionaries'
import { PAYMENT_WINDOW_HOURS } from '@/lib/orders'
import type { LegalSection } from '@/components/legal/LegalPage'

/** The sections of each legal page, in order: the anchor and the dictionary keys' stem. */
const PRIVACY_SECTIONS = ['who', 'data', 'use', 'share', 'keep', 'rights', 'cookies', 'changes'] as const
const TERMS_SECTIONS = [
  'who',
  'pieces',
  'orders',
  'prices',
  'shipping',
  'withdraw',
  'guarantee',
  'complaints',
  'law',
] as const

export const PRIVACY_PATH = '/privacidade'
export const TERMS_PATH = '/termos'
/**
 * Whether the Termos e condições page is on the site. Off since 30 Nov 2026,
 * at the client's request, until its text is ready: /termos answers "not
 * found", the footer leaves its link out, and the line under the order
 * button names only the privacy policy. The text stays editable in Textos.
 */
export const TERMS_LIVE = false

/**
 * The line under the order button. While the terms are hidden, the part
 * that names them goes: "aceitas os [termos] e a [privacidade]" becomes
 * "aceitas a [privacidade]", in either language.
 */
export function consentText(text: string): string {
  return TERMS_LIVE ? text : text.replace(/\b(?:os|the)\s+\[termos\]\s+(?:e|and)\s+/i, '')
}
/** Not small print, but linked beside it in the footer. */
export const CARE_PATH = '/instrucoes-de-lavagem'
/** The Livro de Reclamações Eletrónico, which every shop in Portugal must link to. */
export const COMPLAINTS_BOOK_URL = 'https://www.livroreclamacoes.pt/'

export function privacySections(t: Dictionary): LegalSection[] {
  return PRIVACY_SECTIONS.map((id) => ({ id, title: t.privacy[`${id}Title`], body: t.privacy[`${id}Body`] }))
}

export function termsSections(t: Dictionary): LegalSection[] {
  return TERMS_SECTIONS.map((id) => ({ id, title: t.terms[`${id}Title`], body: t.terms[`${id}Body`] }))
}

/** What the {placeholders} in the legal texts stand for. */
export function legalVars(t: Dictionary): Record<string, string | number> {
  return {
    empresa: t.business.name,
    nif: t.business.nif,
    morada: t.business.address,
    email: t.social.email,
    horas: PAYMENT_WINDOW_HOURS,
  }
}
