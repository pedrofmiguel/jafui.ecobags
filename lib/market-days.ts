import type { Locale } from '@/lib/i18n/dictionaries'
import type { LocalisedCopy } from '@/lib/copy'

/**
 * One market or fair she will be at, where a customer who chose "Entrega em
 * mãos" can collect an order (client, 9 Dec 2026). Kept in the site's copy
 * (pt.marketDays), edited in Localizações under the month's image.
 */
export interface MarketDay {
  id: string
  /** "Mercado da Alegria". */
  name: string
  /** The day, YYYY-MM-DD. */
  date: string
  /** The last day of a fair over several, YYYY-MM-DD. */
  until?: string
  /** "10h–18h". */
  hours?: string
  /** "Praça da Alegria, Porto". */
  place?: string
  /** A page about it: the event, its Instagram, a map. */
  link?: string
}

/** What a customer chooses when none of the dates suit them. */
export const ARRANGE_BY_EMAIL = 'combinar'

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** The list saved in the copy, as far as it makes sense: each with a name and a day. */
export function marketDaysFrom(copy: LocalisedCopy | null | undefined): MarketDay[] {
  const raw = (copy?.pt as { marketDays?: unknown } | undefined)?.marketDays
  if (!Array.isArray(raw)) return []
  return raw
    .filter((d): d is MarketDay => !!d && typeof d === 'object' && typeof d.id === 'string' && typeof d.name === 'string' && typeof d.date === 'string')
    .filter((d) => d.name.trim() && DAY.test(d.date))
}

/** Today in Portugal, YYYY-MM-DD: a market is over once its last day has passed there. */
export function todayInPortugal(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

/** The markets still to come (or on today), soonest first. */
export function upcomingMarkets(days: MarketDay[], today = todayInPortugal()): MarketDay[] {
  return days
    .filter((d) => (d.until && DAY.test(d.until) ? d.until : d.date) >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))
}

/**
 * Day and month names, written out rather than left to Intl: its short
 * Portuguese is "domingo, 13/12" beside the English "Sun 13 Dec", and the
 * same words must come out of the server (emails) and the browser.
 */
const NAMES = {
  pt: {
    days: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
    months: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  },
  en: {
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  },
} as const

function parts(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return { weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay(), month: m - 1, day: d }
}

/** "13 de dezembro" / "13 December". */
function dayMonth(iso: string, locale: Locale): string {
  const { month, day } = parts(iso)
  const names = NAMES[locale === 'en' ? 'en' : 'pt']
  return locale === 'en' ? `${day} ${names.months[month]}` : `${day} de ${names.months[month]}`
}

/**
 * When it is: "domingo, 13 de dezembro, 10h–18h" / "Sunday 13 December,
 * 10h–18h"; a fair over several days "19 a 20 de dezembro" / "19 to 20
 * December", or "30 de dezembro a 2 de janeiro" across two months.
 */
export function marketWhen(market: MarketDay, locale: Locale): string {
  const en = locale === 'en'
  const names = NAMES[en ? 'en' : 'pt']
  const until = market.until && DAY.test(market.until) && market.until > market.date ? market.until : null
  let dates: string
  if (until) {
    const sameMonth = market.date.slice(0, 7) === until.slice(0, 7)
    const from = sameMonth ? String(parts(market.date).day) : dayMonth(market.date, locale)
    dates = `${from} ${en ? 'to' : 'a'} ${dayMonth(until, locale)}`
  } else {
    const weekday = names.days[parts(market.date).weekday]
    dates = `${weekday}${en ? '' : ','} ${dayMonth(market.date, locale)}`
  }
  return [dates, market.hours?.trim()].filter(Boolean).join(', ')
}

/** The whole of it on one line: "Mercado da Alegria, domingo, 13 de dezembro, 10h–18h, Praça da Alegria, Porto". */
export function marketLabel(market: MarketDay, locale: Locale): string {
  return [market.name.trim(), marketWhen(market, locale), market.place?.trim()].filter(Boolean).join(', ')
}

/** A link worth following: only an http(s) address. */
export function marketLink(market: MarketDay): string | null {
  const link = market.link?.trim()
  return link && /^https?:\/\//i.test(link) ? link : null
}

/**
 * What a hand-delivery order keeps of the customer's choice (orders.pickup_market):
 * the market as it was when she chose it, so a later edit to the list leaves
 * the order as it was, or that none of the dates suited her.
 */
export type PickupChoice = MarketDay | { id: typeof ARRANGE_BY_EMAIL }

export const isArranged = (choice: PickupChoice): choice is { id: typeof ARRANGE_BY_EMAIL } =>
  choice.id === ARRANGE_BY_EMAIL

/** The choice an order holds, as far as it makes sense; null when it has none. */
export function pickupChoiceFrom(value: unknown): PickupChoice | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  if (v.id === ARRANGE_BY_EMAIL) return { id: ARRANGE_BY_EMAIL }
  const [market] = marketDaysFrom({ pt: { marketDays: [v] } } as unknown as LocalisedCopy)
  return market ?? null
}

/**
 * The customer's choice on one line, in a language: the market (marketLabel)
 * or `arranged`, the words for "we arrange it by email".
 */
export function pickupChoiceText(choice: PickupChoice, locale: Locale, arranged: string): string {
  return isArranged(choice) ? arranged : marketLabel(choice, locale)
}
