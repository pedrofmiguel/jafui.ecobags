/**
 * Sets the shipping prices (shipping_rates) from BOU express's price list,
 * as the client sent it on 13 Dec 2026: five sheets, sending from mainland
 * Portugal, which are the ones to follow.
 *
 *   npm run shipping:rates                    dev: shows what would change
 *   npm run shipping:rates -- --apply         dev: changes it
 *   npm run shipping:rates -- --prod          prod: shows what would change
 *   npm run shipping:rates -- --prod --apply  prod: changes it
 *   npm run shipping:rates -- --sql           the prices as SQL, for supabase/schema.sql
 *
 * Each price is BOU's + 23% IVA, to the cent. CTT's fuel surcharge is not
 * included, as before. Home delivery (domicílio) for Portugal and the
 * islands, as before; the sheets also price a CTT pickup point.
 *
 * Every zone below ends up with exactly these brackets: prices brought in
 * line, missing ones added, others removed. Zones not below are left alone:
 * the Baleares and Canárias/Ceuta/Melilla/Gibraltar are not on her sheets,
 * so they keep their prices until she confirms them. Rows of a zone the code
 * no longer has (NORUEGA, which became Europa zona 3 on 13 Dec 2026) are
 * removed, so run this on prod only once that code is live there.
 *
 * Take a snapshot first (npm run snapshot): it keeps shipping_rates.
 *
 * Credentials are read like snapshot's: DEV_ and PROD_ from
 * .env.migrate.local, otherwise dev from .env.local.
 */
import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'
import { SHIPPING_ZONES, type ZoneKey } from '../lib/shipping-zones'

dotenv.config({ path: path.resolve(process.cwd(), '.env.migrate.local'), quiet: true })
dotenv.config({ path: path.resolve(process.cwd(), '.env.local'), quiet: true })

/** Up to [kg], BOU's price in euros without IVA, as on her sheets. */
type Sheet = ReadonlyArray<readonly [kg: number, price: number]>

const UP_TO_30KG = [1, 5, 10, 15, 20, 25, 30]
const EUROPA_KG = [1, 2, 3, 4, 5, 10, 15, 20, 25, 30]
const PREMIUM_KG = [0.5, 1, 2, 3, 4, 5, 10, 15, 20, 25, 30]
const brackets = (kg: number[], prices: number[]): Sheet => kg.map((k, i) => [k, prices[i]] as const)

const SHEETS: Partial<Record<ZoneKey, Sheet>> = {
  // PT Continente: 2 dias, entrega ao domicílio
  PT_CONT: brackets(UP_TO_30KG, [2.88, 3.04, 3.77, 4.64, 4.96, 5.65, 5.99]),
  // PT Ilhas: 2 dias, entrega ao domicílio (via marítima)
  PT_ILHAS: brackets(UP_TO_30KG, [5.3, 6.56, 8.73, 11.4, 14.07, 16.69, 19.31]),
  // ES Espanha: em 2 dias, península
  ES: brackets(UP_TO_30KG, [4.08, 4.7, 6.05, 9.04, 11.54, 13.92, 16.19]),
  // Europa (EMS Economy), zona 2 and zona 3 (Norway included)
  EUROPA_Z2: brackets(EUROPA_KG, [10.94, 11.73, 13.33, 14.92, 16.52, 21.3, 29.27, 37.35, 45.21, 53.18]),
  EUROPA_Z3: brackets(EUROPA_KG, [11.65, 12.88, 15.33, 17.79, 20.24, 27.59, 39.86, 52.13, 64.39, 76.66]),
  // Internacional Premium
  PREMIUM_Z2_3_4: brackets(PREMIUM_KG, [17.99, 18.23, 21.33, 25.12, 27.91, 31.27, 45.38, 62.47, 79.57, 98.97, 118.37]),
  PREMIUM_Z5_6: brackets(PREMIUM_KG, [18.51, 18.75, 23.56, 28.51, 33.2, 37.65, 64.43, 92.02, 118.33, 144.11, 168.74]),
  PREMIUM_Z7_15: brackets(PREMIUM_KG, [28.78, 29.15, 36.51, 45.22, 54.26, 62.84, 109.79, 151.73, 191.72, 224.27, 255.37]),
  PREMIUM_Z9: brackets(PREMIUM_KG, [26.21, 26.55, 29.21, 34.01, 38.56, 42.87, 69.53, 97.0, 123.19, 148.86, 173.38]),
  PREMIUM_Z13: brackets(PREMIUM_KG, [41.58, 42.11, 63.06, 78.37, 87.42, 96.01, 160.97, 234.81, 305.21, 340.8, 374.81]),
}

/** BOU's price + 23% IVA, to the cent, in whole cents so nothing drifts. */
function withVat(price: number): number {
  return Math.round((Math.round(price * 100) * 123) / 100) / 100
}

/** The rows each zone should have. */
function wanted() {
  return Object.entries(SHEETS).flatMap(([zone, sheet]) =>
    sheet!.map(([kg, price], i) => ({ zone, max_weight_g: Math.round(kg * 1000), price: withVat(price), sort_order: i + 1 }))
  )
}

const euros = (n: number) => `${n.toFixed(2).replace('.', ',')} €`
const weight = (g: number) => (g >= 1000 ? `${g / 1000} kg` : `${g} g`)

interface Row {
  id: string
  zone: string | null
  max_weight_g: number
  price: number
  sort_order: number | null
}

async function main() {
  const args = new Set(process.argv.slice(2))

  if (args.has('--sql')) {
    const lines = wanted().map((r) => `  ('${r.zone}', ${r.max_weight_g}, ${r.price.toFixed(2)}, ${r.sort_order})`)
    console.log(lines.join(',\n'))
    return
  }

  const prod = args.has('--prod')
  const apply = args.has('--apply')
  const url = prod ? process.env.PROD_SUPABASE_URL : (process.env.DEV_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL)
  const key = prod
    ? process.env.PROD_SUPABASE_SERVICE_ROLE_KEY
    : process.env.DEV_SUPABASE_URL
      ? process.env.DEV_SUPABASE_SERVICE_ROLE_KEY
      : process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error(`No credentials for ${prod ? 'prod' : 'dev'}.`)
  const db = createClient(url, key, { auth: { persistSession: false } })

  const { data, error } = await db.from('shipping_rates').select('id, zone, max_weight_g, price, sort_order')
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as Row[]
  const zoneOf = (r: Row) => r.zone ?? 'PT_CONT'
  const known = new Set<string>(SHIPPING_ZONES.map((z) => z.key))

  const updates: { id: string; price: number; sort_order: number; line: string }[] = []
  const inserts: ReturnType<typeof wanted> = []
  const deletes: { id: string; line: string }[] = []

  for (const want of wanted()) {
    const have = rows.find((r) => zoneOf(r) === want.zone && r.max_weight_g === want.max_weight_g)
    if (!have) {
      inserts.push(want)
    } else if (Number(have.price) !== want.price || have.sort_order !== want.sort_order) {
      const what = Number(have.price) !== want.price ? `${euros(Number(have.price))} → ${euros(want.price)}` : 'order only'
      updates.push({ id: have.id, price: want.price, sort_order: want.sort_order, line: `~ ${want.zone} up to ${weight(want.max_weight_g)}: ${what}` })
    }
  }
  for (const r of rows) {
    const zone = zoneOf(r)
    const sheet = SHEETS[zone as ZoneKey]
    if (!known.has(zone)) {
      deletes.push({ id: r.id, line: `- ${zone} up to ${weight(r.max_weight_g)} (${euros(Number(r.price))}): the zone no longer exists` })
    } else if (sheet && !sheet.some(([kg]) => Math.round(kg * 1000) === r.max_weight_g)) {
      deletes.push({ id: r.id, line: `- ${zone} up to ${weight(r.max_weight_g)} (${euros(Number(r.price))}): not on her sheet` })
    }
  }

  console.log(`${prod ? 'PROD' : 'dev'}: ${rows.length} rows now.`)
  for (const u of updates) console.log(u.line)
  for (const i of inserts) console.log(`+ ${i.zone} up to ${weight(i.max_weight_g)}: ${euros(i.price)}`)
  for (const d of deletes) console.log(d.line)
  const untouched = [...new Set(rows.map(zoneOf))].filter((z) => known.has(z) && !SHEETS[z as ZoneKey])
  console.log(`Left as they are (not on her sheets): ${untouched.join(', ') || 'none'}.`)

  const total = updates.length + inserts.length + deletes.length
  if (!total) return console.log('Nothing to change.')
  if (!apply) return console.log(`${total} changes. Nothing written: run again with --apply.`)

  for (const u of updates) {
    const { error } = await db.from('shipping_rates').update({ price: u.price, sort_order: u.sort_order }).eq('id', u.id)
    if (error) throw new Error(`${u.line}: ${error.message}`)
  }
  if (inserts.length) {
    const { error } = await db.from('shipping_rates').insert(inserts)
    if (error) throw new Error(`Adding brackets: ${error.message}`)
  }
  if (deletes.length) {
    const { error } = await db.from('shipping_rates').delete().in('id', deletes.map((d) => d.id))
    if (error) throw new Error(`Removing brackets: ${error.message}`)
  }
  console.log(`${total} changes written to ${prod ? 'PROD' : 'dev'}.`)
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
