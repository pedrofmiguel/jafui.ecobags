import type { Dictionary } from '@/lib/i18n/dictionaries'

/** How tall the bar is when it shows; everything under the header moves down by it (--jf-bar). */
export const ANNOUNCEMENT_HEIGHT = '2rem'

/**
 * The bar above the menu (client, 2 Dec 2026: "Enviamos para todo o mundo"),
 * or null when it is hidden. A text cannot be left empty in Textos (an empty
 * one falls back to the built-in), so a single "-" is the way to hide it.
 */
export function announcementText(t: Dictionary): string | null {
  const text = t.announcement.text.trim()
  return text && text !== '-' ? text : null
}
