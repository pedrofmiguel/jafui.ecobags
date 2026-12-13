/**
 * Shipping zones: groups of destinations that share one price list. Which
 * zone an address is in comes from its country and, for Portugal and
 * Spain, its postcode; the prices themselves are shipping_rates rows for
 * that zone, set in Admin → Envios.
 *
 * The zones follow BOU express's (CTT Expresso) price list as the client
 * sent it on 13 Dec 2026, sending from mainland Portugal to a home address,
 * which is the one to follow. Their prices are set from it by
 * `npm run shipping:rates` (scripts/shipping-rates.ts): BOU's price + 23%
 * IVA, no fuel surcharge.
 *
 * A country in no zone has no automatic price: the checkout says the
 * shipping will be quoted, and the atelier sets it when approving. So does
 * a zone without rates. Where the shop does not send at all is shipsTo().
 */

export const SHIPPING_ZONES = [
  { key: 'PT_CONT', name: 'Portugal Continental', service: 'Em 2 Dias, entrega ao domicílio' },
  { key: 'PT_ILHAS', name: 'Madeira e Açores', service: 'Em 2 Dias, entrega ao domicílio (por via marítima)' },
  { key: 'ES', name: 'Espanha', service: 'Em 2 Dias' },
  { key: 'EUROPA_Z2', name: 'Europa, zona 2', service: 'Europa (EMS Economy), cerca de 4 dias' },
  { key: 'EUROPA_Z3', name: 'Europa, zona 3', service: 'Europa (EMS Economy), cerca de 4 dias' },
  { key: 'PREMIUM_Z2_3_4', name: 'Internacional, zonas 2 a 4', service: 'Internacional Premium' },
  { key: 'PREMIUM_Z5_6', name: 'Internacional, zonas 5 e 6', service: 'Internacional Premium' },
  { key: 'PREMIUM_Z9', name: 'Estados Unidos e Canadá', service: 'Internacional Premium, zona 9' },
  { key: 'PREMIUM_Z7_15', name: 'Internacional, zonas 7, 8, 10 a 12, 14 e 15', service: 'Internacional Premium' },
  { key: 'PREMIUM_Z13', name: 'Internacional, zona 13', service: 'Internacional Premium' },
] as const

export type ZoneKey = (typeof SHIPPING_ZONES)[number]['key']

/** Rows from before zones existed have none: they were mainland Portugal's. */
export const HOME_ZONE: ZoneKey = 'PT_CONT'

/**
 * The countries each zone takes as a whole. Portugal and Spain are decided
 * in zoneFor(). From BOU's lists: a country on its Europa list
 * goes by Europa, which is cheaper than Premium; the rest by its Premium
 * zone. Europe included: Andorra, Bulgaria, Croatia... are on the Premium
 * list only.
 *
 * Norway is plain Europa zona 3, as on her list of 13 Dec 2026. It had a
 * zone of its own until then, with a customs fee of 19,76 € on top.
 */
const ZONE_COUNTRIES: Partial<Record<ZoneKey, readonly string[]>> = {
  EUROPA_Z2: ['AT', 'BE', 'CH', 'CZ', 'DE', 'FR', 'GB', 'GR', 'HU', 'IE', 'IS', 'IT', 'LT', 'LU', 'NL', 'SI', 'SK'],
  EUROPA_Z3: ['DK', 'EE', 'FI', 'LV', 'MT', 'NO', 'PL', 'SE'],
  PREMIUM_Z2_3_4: ['AD', 'MC', 'VA'],
  PREMIUM_Z5_6: ['AL', 'BA', 'BG', 'CY', 'FO', 'GG', 'GL', 'HR', 'JE', 'LI', 'ME', 'MK', 'RO', 'RS', 'SM', 'XK'],
  PREMIUM_Z9: ['CA', 'US'],
  PREMIUM_Z7_15: [
    'AE', 'AG', 'AI', 'AM', 'AO', 'AR', 'AU', 'AW', 'AZ', 'BB', 'BD', 'BH', 'BL', 'BM', 'BO', 'BQ', 'BR', 'BS', 'BY',
    'BZ', 'CL', 'CN', 'CO', 'CR', 'CU', 'CV', 'CW', 'DM', 'DO', 'DZ', 'EC', 'EG', 'FK', 'GD', 'GE', 'GF', 'GP', 'GT',
    'GW', 'GY', 'HK', 'HN', 'HT', 'ID', 'IL', 'IN', 'JM', 'JO', 'JP', 'KG', 'KR', 'KW', 'KY', 'KZ', 'LC', 'LY', 'MA',
    'MD', 'MO', 'MQ', 'MS', 'MX', 'MY', 'MZ', 'NI', 'OM', 'PA', 'PE', 'PH', 'PR', 'PY', 'QA', 'RU', 'SA', 'SG', 'SR',
    'ST', 'SV', 'SX', 'TC', 'TH', 'TJ', 'TM', 'TN', 'TR', 'TT', 'TW', 'UA', 'UY', 'UZ', 'VC', 'VE', 'VG', 'VN',
  ],
  PREMIUM_Z13: [
    'AF', 'AS', 'BF', 'BI', 'BJ', 'BN', 'BT', 'BW', 'CD', 'CF', 'CG', 'CI', 'CK', 'CM', 'DJ', 'ER', 'ET', 'FJ', 'FM',
    'GA', 'GH', 'GM', 'GN', 'GQ', 'GU', 'IQ', 'IR', 'KE', 'KH', 'KI', 'KM', 'KN', 'LA', 'LB', 'LK', 'LR', 'LS', 'MG',
    'MH', 'ML', 'MM', 'MN', 'MP', 'MR', 'MU', 'MV', 'MW', 'NA', 'NC', 'NE', 'NG', 'NP', 'NR', 'NU', 'NZ', 'PF', 'PG',
    'PK', 'PW', 'RE', 'RW', 'SB', 'SC', 'SD', 'SH', 'SL', 'SN', 'SO', 'SS', 'SY', 'SZ', 'TD', 'TG', 'TL', 'TO', 'TV',
    'TZ', 'UG', 'VI', 'VU', 'WS', 'YE', 'YT', 'ZA', 'ZM', 'ZW',
  ],
}

const ZONE_OF_COUNTRY = new Map<string, ZoneKey>(
  Object.entries(ZONE_COUNTRIES).flatMap(([zone, codes]) => codes!.map((c) => [c, zone as ZoneKey] as const))
)

/**
 * Where the shop does not send: the Balearic and Canary Islands, Ceuta,
 * Melilla and Gibraltar. Her BOU sheets of 13 Dec 2026 do not price them, so
 * since then the checkout does not take them (Gibraltar is off its list) and
 * neither does /api/orders. Spanish postcodes by their first two digits:
 * Baleares, Las Palmas, Santa Cruz de Tenerife, Ceuta, Melilla.
 */
const NOT_SHIPPED_COUNTRIES = new Set(['GI'])
const ES_NOT_SHIPPED = ['07', '35', '38', '51', '52']

/** False where the shop does not send. Until the postcode is typed, Spain counts as its mainland. */
export function shipsTo(country: string | null | undefined, postalCode: string = ''): boolean {
  if (!country) return true
  if (NOT_SHIPPED_COUNTRIES.has(country)) return false
  if (country === 'ES') return !ES_NOT_SHIPPED.includes(postalCode.replace(/\D/g, '').slice(0, 2))
  return true
}

/**
 * The zone a delivery address is in, or null when there is no automatic
 * price for it. No country means an order from before the checkout asked,
 * all of them in Portugal. Until the postcode is typed, Portugal and Spain
 * count as their mainland.
 */
export function zoneFor(country: string | null | undefined, postalCode: string = ''): ZoneKey | null {
  if (!shipsTo(country, postalCode)) return null
  const digits = postalCode.replace(/\D/g, '')
  if (!country || country === 'PT') {
    // CP4 9000–9499 Madeira, 9500–9999 Açores.
    return digits.length >= 4 && Number(digits.slice(0, 4)) >= 9000 ? 'PT_ILHAS' : 'PT_CONT'
  }
  if (country === 'ES') return 'ES'
  return ZONE_OF_COUNTRY.get(country) ?? null
}

export function zoneName(zone: string | null | undefined): string {
  return SHIPPING_ZONES.find((z) => z.key === zone)?.name ?? 'Sem zona'
}

/** The countries a zone takes, as codes, for the backoffice. */
export function zoneCountries(zone: ZoneKey): readonly string[] {
  switch (zone) {
    case 'PT_CONT':
    case 'PT_ILHAS':
      return ['PT']
    case 'ES':
      return ['ES']
    default:
      return ZONE_COUNTRIES[zone] ?? []
  }
}

/** For zones a postcode decides, what decides it, for the backoffice. */
export const ZONE_POSTCODES: Partial<Record<ZoneKey, string>> = {
  PT_CONT: 'códigos postais 1000 a 8999',
  PT_ILHAS: 'códigos postais 9000 a 9999',
  ES: 'a península: não enviamos para as Baleares, as Canárias, Ceuta e Melilla (códigos postais começados por 07, 35, 38, 51 e 52)',
}

/** Where the shop does not send, in words, for the backoffice. */
export const NOT_SHIPPED_TEXT = 'Gibraltar e, em Espanha, as Baleares, as Canárias, Ceuta e Melilla'

/** EU members, plus Monaco, which is inside the EU's customs territory. */
const EU_CUSTOMS = new Set([
  'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU',
  'LV', 'MC', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK',
])

/**
 * True when the parcel crosses a customs border, so the customer may pay
 * import taxes on arrival: outside the EU. (The parts of Spain outside its
 * VAT area, Canárias, Ceuta and Melilla, are not shipped to.)
 */
export function crossesCustoms(country: string | null | undefined): boolean {
  if (!country) return false
  return !EU_CUSTOMS.has(country)
}
