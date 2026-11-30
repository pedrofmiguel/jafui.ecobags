/**
 * A snapshot of the catalogue, read from dev and prod into local files.
 *
 *   npm run snapshot
 *
 * It only reads. Each project's snapshot goes to
 * photo-backups/<project>/catalogue-<date>-<time>.json (git-ignored): every
 * row, every column, of the tables below, as they are now. Take one before a
 * migrate:prod or any clean-up, so what is overwritten can be looked up or
 * put back.
 *
 * Left out on purpose: orders and order items (customers' names and
 * addresses), the staff accounts, and the photographs themselves (they are in
 * Storage, which the rows only point at).
 *
 * Credentials are read like migrate:prod's: DEV_ and PROD_ from
 * .env.migrate.local, otherwise dev from .env.local. A project with no
 * credentials is skipped.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as fs from 'fs'
import * as path from 'path'

dotenv.config({ path: path.resolve(process.cwd(), '.env.migrate.local'), quiet: true })
dotenv.config({ path: path.resolve(process.cwd(), '.env.local'), quiet: true })

/** The catalogue, the shop's words and its settings. In the order they hang together. */
const TABLES = [
  'product_categories',
  'tags',
  'collections',
  'products',
  'product_variants',
  'product_tags',
  'coupons',
  'shipping_rates',
  'store_locations',
  'site_settings',
] as const

type Row = Record<string, unknown>

const projects = [
  {
    name: 'dev',
    url: process.env.DEV_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.DEV_SUPABASE_URL ? process.env.DEV_SUPABASE_SERVICE_ROLE_KEY : process.env.SUPABASE_SERVICE_ROLE_KEY,
  },
  { name: 'prod', url: process.env.PROD_SUPABASE_URL, key: process.env.PROD_SUPABASE_SERVICE_ROLE_KEY },
]

/** Every row of a table, a thousand at a time. */
async function all(db: SupabaseClient, table: string): Promise<Row[]> {
  const rows: Row[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select('*').range(from, from + 999)
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...((data ?? []) as Row[]))
    if (!data || data.length < 1000) return rows
  }
}

/** 2026-11-30-1915, in Lisbon time, for the file name. */
function stamp(d: Date): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d)
      .map((p) => [p.type, p.value])
  )
  return `${parts.year}-${parts.month}-${parts.day}-${parts.hour}${parts.minute}`
}

async function main() {
  const now = new Date()
  let done = 0
  for (const p of projects) {
    if (!p.url || !p.key) {
      console.log(`${p.name}: no credentials, skipped`)
      continue
    }
    const ref = p.url.match(/^https:\/\/([a-z0-9]+)\./)?.[1]
    if (!ref) throw new Error(`${p.name}: cannot read the project from its URL`)
    const db = createClient(p.url, p.key, { auth: { autoRefreshToken: false, persistSession: false } })

    const tables: Record<string, Row[]> = {}
    for (const t of TABLES) tables[t] = await all(db, t)

    const dir = path.resolve(process.cwd(), 'photo-backups', ref)
    fs.mkdirSync(dir, { recursive: true })
    const file = path.join(dir, `catalogue-${stamp(now)}.json`)
    // Never over an earlier snapshot: two in the same minute stop here.
    if (fs.existsSync(file)) throw new Error(`${path.relative(process.cwd(), file)} already exists`)
    fs.writeFileSync(file, JSON.stringify({ project: p.name, ref, taken_at: now.toISOString(), tables }, null, 2))

    const counts = TABLES.map((t) => `${t} ${tables[t].length}`).join(', ')
    const size = (fs.statSync(file).size / 1024).toFixed(0)
    console.log(`${p.name} (${ref.slice(0, 4)}…): ${path.relative(process.cwd(), file)}, ${size} KB\n  ${counts}`)
    done++
  }
  if (!done) throw new Error('No project had credentials.')
}

main().catch((e) => {
  console.error(`\n✖ ${e instanceof Error ? e.message : e}\n`)
  process.exit(1)
})
