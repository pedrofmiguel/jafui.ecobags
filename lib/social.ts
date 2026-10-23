import type { Dictionary } from '@/lib/i18n/dictionaries'

export interface SocialLink {
  /** What the link is: "Instagram". */
  label: string
  /** Who it reaches: "@jafui.ecobags", or the address itself for email. */
  handle: string
  href: string
  /** Opens in this tab (a mail link) rather than a new one. */
  mail: boolean
}

/**
 * Where to find her, as the footer, Contactos and Em Breve all list it,
 * from the dictionary's `social` texts (Textos → Redes e contacto).
 */
export function socialLinks(t: Dictionary): SocialLink[] {
  const s = t.social
  return [
    { label: s.instagramLabel, handle: s.instagramHandle, href: s.instagramUrl, mail: false },
    { label: s.facebookLabel, handle: s.facebookHandle, href: s.facebookUrl, mail: false },
    { label: s.emailLabel, handle: s.email, href: `mailto:${s.email}`, mail: true },
  ]
}
