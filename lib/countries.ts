/**
 * The countries the checkout offers, as ISO 3166-1 alpha-2 codes. An order
 * stores the code ("PT"), never the name: the name depends on the language
 * it is read in, and shipping prices by zone (abroad) will key on the code.
 *
 * Names come from the browser's or server's own Intl data, so the list is
 * in the visitor's language with nothing to translate here. Left out: the
 * uninhabited territories nobody ships to (Antarctica, Bouvet Island, ...).
 */
export const COUNTRY_CODES = [
  'AD', 'AE', 'AF', 'AG', 'AI', 'AL', 'AM', 'AO', 'AR', 'AS', 'AT', 'AU', 'AW', 'AX', 'AZ',
  'BA', 'BB', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BL', 'BM', 'BN', 'BO', 'BQ', 'BR', 'BS', 'BT', 'BW', 'BY', 'BZ',
  'CA', 'CC', 'CD', 'CF', 'CG', 'CH', 'CI', 'CK', 'CL', 'CM', 'CN', 'CO', 'CR', 'CU', 'CV', 'CW', 'CX', 'CY', 'CZ',
  'DE', 'DJ', 'DK', 'DM', 'DO', 'DZ',
  'EC', 'EE', 'EG', 'EH', 'ER', 'ES', 'ET',
  'FI', 'FJ', 'FK', 'FM', 'FO', 'FR',
  'GA', 'GB', 'GD', 'GE', 'GF', 'GG', 'GH', 'GI', 'GL', 'GM', 'GN', 'GP', 'GQ', 'GR', 'GT', 'GU', 'GW', 'GY',
  'HK', 'HN', 'HR', 'HT', 'HU',
  'ID', 'IE', 'IL', 'IM', 'IN', 'IO', 'IQ', 'IR', 'IS', 'IT',
  'JE', 'JM', 'JO', 'JP',
  'KE', 'KG', 'KH', 'KI', 'KM', 'KN', 'KP', 'KR', 'KW', 'KY', 'KZ',
  'LA', 'LB', 'LC', 'LI', 'LK', 'LR', 'LS', 'LT', 'LU', 'LV', 'LY',
  'MA', 'MC', 'MD', 'ME', 'MF', 'MG', 'MH', 'MK', 'ML', 'MM', 'MN', 'MO', 'MP', 'MQ', 'MR', 'MS', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ',
  'NA', 'NC', 'NE', 'NF', 'NG', 'NI', 'NL', 'NO', 'NP', 'NR', 'NU', 'NZ',
  'OM',
  'PA', 'PE', 'PF', 'PG', 'PH', 'PK', 'PL', 'PM', 'PN', 'PR', 'PS', 'PT', 'PW', 'PY',
  'QA',
  'RE', 'RO', 'RS', 'RU', 'RW',
  'SA', 'SB', 'SC', 'SD', 'SE', 'SG', 'SH', 'SI', 'SJ', 'SK', 'SL', 'SM', 'SN', 'SO', 'SR', 'SS', 'ST', 'SV', 'SX', 'SY', 'SZ',
  'TC', 'TD', 'TG', 'TH', 'TJ', 'TK', 'TL', 'TM', 'TN', 'TO', 'TR', 'TT', 'TV', 'TW', 'TZ',
  'UA', 'UG', 'US', 'UY', 'UZ',
  'VA', 'VC', 'VE', 'VG', 'VI', 'VN', 'VU',
  'WF', 'WS',
  // Kosovo has no ISO code of its own: XK is the one in common use, and Intl
  // names it.
  'XK',
  'YE', 'YT',
  'ZA', 'ZM', 'ZW',
] as const

/** Where most orders go, so it is chosen to begin with and listed first. */
export const HOME_COUNTRY = 'PT'

const KNOWN = new Set<string>(COUNTRY_CODES)

export function isCountryCode(value: unknown): value is string {
  return typeof value === 'string' && KNOWN.has(value)
}

/**
 * A country's name in the given language. Anything that is not a code (an
 * order from before the list, when the country was typed by hand) is shown
 * as it was typed.
 */
export function countryName(value: string, locale: string): string {
  if (!isCountryCode(value)) return value
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(value) ?? value
  } catch {
    return value
  }
}

/** The checkout's list: Portugal first, then the rest by name in this language. */
export function countryOptions(locale: string): Array<{ code: string; name: string }> {
  const rest = COUNTRY_CODES.filter((c) => c !== HOME_COUNTRY)
    .map((code) => ({ code, name: countryName(code, locale) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale))
  return [{ code: HOME_COUNTRY, name: countryName(HOME_COUNTRY, locale) }, ...rest]
}

/**
 * A Portuguese postal code written as 0000-000, accepting it typed without
 * the dash; null when it is not one.
 */
export function portuguesePostalCode(value: string): string | null {
  const m = value.trim().match(/^(\d{4})\s*-?\s*(\d{3})$/)
  return m ? `${m[1]}-${m[2]}` : null
}
