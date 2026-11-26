import type { Locale } from '@/lib/i18n/dictionaries'
import type { Tag } from '@/types'

/** A tag's name in the site's language: the English one when it has one, the Portuguese otherwise. */
export function tagName(tag: Pick<Tag, 'name' | 'name_en'>, locale: Locale): string {
  return locale === 'en' && tag.name_en?.trim() ? tag.name_en.trim() : tag.name
}
