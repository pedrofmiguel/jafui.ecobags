import { textAt, type LocalisedCopy } from '@/lib/copy'
import { EMAIL_TEXT_DEFAULTS, type EmailText } from '@/lib/email-templates'
import type { Dictionary, Locale } from '@/lib/i18n/dictionaries'
import type { TextField, TextGroup } from '@/lib/text-fields'

/** For the search: lower case, accents folded, so "cupao" finds "Cupão". */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/** The built-in text of a field, in that language (the emails and shared texts have only Portuguese). */
export function textOriginal(
  group: TextGroup,
  field: TextField,
  defaults: Record<Locale, Dictionary>,
  locale: Locale
): string {
  if (group.scope === 'email') return EMAIL_TEXT_DEFAULTS[field.key.slice('email.'.length) as keyof EmailText] ?? ''
  return textAt(group.scope === 'shared' ? defaults.pt : defaults[locale], field.key) ?? ''
}

/** What she has written for a field, in that language; empty when it is the original. */
export function textValue(group: TextGroup, field: TextField, copy: LocalisedCopy, locale: Locale): string {
  return (group.scope ? copy.pt : copy[locale])?.text?.[field.key] ?? ''
}

/** Where a field sits on its subpage, for links that jump straight to it. */
export const fieldAnchor = (key: string) => `t-${key}`
