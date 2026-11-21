import { ADDRESS_FORMATS, type RawAddressFormat } from '@/lib/address-formats'
import { countryName, portuguesePostalCode } from '@/lib/countries'

/**
 * What a delivery address looks like in each country: which fields the
 * checkout shows, which are required, the postcode's format and the state
 * or province list. From lib/address-formats.ts (Google's address data),
 * with our own changes below. The checkout and /api/orders both use it, so
 * the browser and the server check an address the same way.
 */

/** Our changes to Google's data. A re-run of the generator keeps them. */
const OVERRIDES: Record<string, (f: RawAddressFormat) => RawAddressFormat> = {
  // Google asks for the province, but the postcode already says it and CTT
  // does not need it: one field less.
  ES: (f) => ({ ...f, fields: f.fields.replace('S', ''), required: f.required.replace('S', '') }),
}

/** Google's generic format, for a country it does not list. */
const GENERIC: RawAddressFormat = { fields: 'ACZ', required: 'AC' }

/** The name the state or province field goes by, as the dictionary has it. */
export type RegionKind = 'state' | 'province' | 'prefecture' | 'county' | 'region'
/** The name the postcode goes by. */
export type PostcodeKind = 'postal' | 'zip' | 'pin' | 'eircode'

export interface AddressFormat {
  city: boolean
  cityRequired: boolean
  postcode: boolean
  postcodeRequired: boolean
  postcodeKind: PostcodeKind
  /** One real postcode, shown as the example. */
  postcodeExample?: string
  /** Digits only (with spaces or dashes): the phone shows its number pad. */
  postcodeNumeric: boolean
  region: boolean
  regionRequired: boolean
  regionKind: RegionKind
  /** [value, label] to choose from. Without one, the field is typed in. */
  regions?: ReadonlyArray<readonly [string, string]>
}

const REGION_KINDS: Record<string, RegionKind> = {
  state: 'state',
  province: 'province',
  prefecture: 'prefecture',
  county: 'county',
}
const POSTCODE_KINDS: Record<string, PostcodeKind> = { zip: 'zip', pin: 'pin', eircode: 'eircode' }

function raw(country: string): RawAddressFormat {
  const base = ADDRESS_FORMATS[country] ?? GENERIC
  return OVERRIDES[country]?.(base) ?? base
}

export function addressFormat(country: string): AddressFormat {
  const f = raw(country)
  const has = (x: string) => f.fields.includes(x)
  const needs = (x: string) => f.required.includes(x)
  return {
    city: has('C'),
    cityRequired: needs('C'),
    postcode: has('Z'),
    postcodeRequired: needs('Z'),
    postcodeKind: POSTCODE_KINDS[f.zipName ?? ''] ?? 'postal',
    postcodeExample: country === 'PT' ? '0000-000' : f.zipex,
    postcodeNumeric: !!f.zip && !/[A-Za-z]/.test(f.zip.replace(/\\[dD]/g, '')),
    region: has('S'),
    regionRequired: needs('S'),
    regionKind: REGION_KINDS[f.regionName ?? ''] ?? 'region',
    regions: has('S') ? f.regions : undefined,
  }
}

/**
 * A postcode as it is stored: Portugal's as 0000-000 (typed with or without
 * the dash), anyone else's trimmed, upper-case, single-spaced.
 */
export function normalizePostcode(country: string, value: string): string {
  if (country === 'PT') return portuguesePostalCode(value) ?? value.trim()
  return value.trim().toUpperCase().replace(/\s+/g, ' ')
}

/** True when the postcode fits the country's format, or it has none to check. */
export function postcodeFits(country: string, value: string): boolean {
  const pattern = raw(country).zip
  if (!pattern) return true
  try {
    return new RegExp(`^(?:${pattern})$`, 'i').test(normalizePostcode(country, value))
  } catch {
    return true
  }
}

export interface AddressInput {
  address: string
  city: string
  postal_code: string
  region: string
}

/**
 * Checks a delivery address against its country's rules and returns it as
 * it is stored (fields the country does not have left empty), or null when
 * something required is missing or does not fit.
 */
export function checkAddress(country: string, input: Partial<AddressInput>): AddressInput | null {
  const f = addressFormat(country)
  const address = (input.address ?? '').trim()
  const city = f.city ? (input.city ?? '').trim() : ''
  const postal_code = f.postcode ? normalizePostcode(country, input.postal_code ?? '') : ''
  let region = f.region ? (input.region ?? '').trim() : ''

  if (!address) return null
  if (f.cityRequired && !city) return null
  if (f.postcodeRequired && !postal_code) return null
  if (postal_code && !postcodeFits(country, postal_code)) return null
  if (f.regionRequired && !region) return null
  if (region && f.regions) {
    // From the list only; a label sent instead of its value still counts.
    const match = f.regions.find(([value, label]) => value === region || label === region)
    if (!match) return null
    region = match[0]
  }
  return { address, city, postal_code, region }
}

/**
 * The region for people, with the code that goes on the parcel where the
 * list has one: "California (CA)".
 */
export function regionLabel(country: string | null | undefined, region: string | null | undefined): string {
  if (!region) return ''
  const regions = country ? raw(country).regions : undefined
  const label = regions?.find(([value]) => value === region)?.[1]
  return label && label !== region ? `${label} (${region})` : region
}

/** An order's address on one line, for the backoffice: "Rua X, 4000-000 Porto, Portugal". */
export function addressLine(
  o: {
    address: string
    postal_code?: string | null
    city?: string | null
    region?: string | null
    country?: string | null
  },
  locale = 'pt'
): string {
  const place = [o.postal_code, o.city].filter(Boolean).join(' ')
  const country = o.country ? countryName(o.country, locale) : ''
  return [o.address, place, regionLabel(o.country, o.region), country].filter(Boolean).join(', ')
}
