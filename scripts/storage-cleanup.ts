/**
 * Deletes the photographs nothing on the site uses, on DEV or PROD.
 *
 *   npm run photos:cleanup                      dry run on DEV: what would go; deletes nothing
 *   npm run photos:cleanup -- --apply           deletes them on DEV
 *   npm run photos:cleanup -- --prod            dry run on PROD
 *   npm run photos:cleanup -- --prod --apply    deletes them on PROD
 *
 * Kept, always:
 *  - Every file something points at: a product's or a variant's gallery, a
 *    coleção's cover, a past order's line (orders show the piece's photo),
 *    and anything in the site settings (Textos: Sobre, the front page's
 *    photos, the markets of the month...). Whole rows are searched, so a
 *    photo in a column added later is still found.
 *  - Anything uploaded in the last 24 hours: a photo is in storage before
 *    the product it belongs to is saved.
 *  - Every bucket but product-images.
 *
 * Big photos that ARE used are not this script's business: shrink them in
 * place with `npm run photos:recompress` (it keeps the originals).
 *
 * The full list of what would go, biggest first, is written to
 * photo-backups/<project>/unused-<date>.txt (git-ignored). Deleting cannot be
 * undone, and nothing is backed up: these are files nothing shows, and
 * downloading them all to keep would cost their size in egress.
 *
 * Credentials as for recompress-photos.ts: DEV from .env.migrate.local
 * (DEV_SUPABASE_URL, DEV_SUPABASE_SERVICE_ROLE_KEY) or else the active keys
 * in .env.local; PROD from .env.migrate.local.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as fs from 'fs'
import * as path from 'path'

dotenv.config({ path: path.resolve(process.cwd(), '.env.migrate.local'), quiet: true })
// Read second so it never overrides the DEV_ / PROD_ values above.
dotenv.config({ path: path.resolve(process.cwd(), '.env.local'), quiet: true })

type Row = Record<string, unknown>

const BUCKET = 'product-images'
const RECENT_MS = 24 * 60 * 60 * 1000
/** Tables whose rows may point at a photo. Searched whole. */
const TABLES = ['products', 'product_variants', 'collections', 'order_items', 'site_settings', 'store_locations', 'tags']

const args = process.argv.slice(2)
const APPLY = args.includes('--apply')
const PROD = args.includes('--prod')
for (const a of args) if (!['--apply', '--prod'].includes(a)) fail(`Unknown option ${a}`)

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}

const env = PROD
  ? { url: process.env.PROD_SUPABASE_URL, key: process.env.PROD_SUPABASE_SERVICE_ROLE_KEY, name: 'PROD' }
  : process.env.DEV_SUPABASE_URL
    ? { url: process.env.DEV_SUPABASE_URL, key: process.env.DEV_SUPABASE_SERVICE_ROLE_KEY, name: 'DEV' }
    : { url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY, name: 'DEV' }
if (!env.url || !env.key) fail(`No ${env.name} credentials (see the top of this file).`)

const URL_BASE = env.url.replace(/\/+$/, '')
const REF = URL_BASE.match(/^https:\/\/([a-z0-9]+)\./)?.[1] ?? 'project'
const SHORT = `${REF.slice(0, 4)}…`
const db: SupabaseClient = createClient(URL_BASE, env.key, { auth: { autoRefreshToken: false, persistSession: false } })

const size = (bytes: number) =>
  bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(2)} GB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** This bucket's public and resized addresses; the path follows. */
const ADDRESS = new RegExp(
  `${escape(URL_BASE)}/storage/v1/(?:object|render/image)/public/${escape(BUCKET)}/([^\\s"'<>?#)]+)`,
  'g'
)

/** Every storage path of this bucket mentioned anywhere inside a value. */
function collect(v: unknown, into: Set<string>) {
  if (Array.isArray(v)) v.forEach((x) => collect(x, into))
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => collect(x, into))
  else if (typeof v === 'string') {
    for (const m of v.matchAll(ADDRESS)) {
      try {
        into.add(decodeURIComponent(m[1]))
      } catch {
        into.add(m[1])
      }
    }
  }
}

async function all(table: string): Promise<Row[]> {
  const rows: Row[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select('*').range(from, from + 999)
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...((data ?? []) as Row[]))
    if (!data || data.length < 1000) return rows
  }
}

interface StoredFile {
  path: string
  bytes: number
  created: number
}

/** Every file in the bucket, folders walked. */
async function listAll(folder = ''): Promise<StoredFile[]> {
  const out: StoredFile[] = []
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(BUCKET).list(folder, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } })
    if (error) throw new Error(`listing ${folder || '(top)'}: ${error.message}`)
    for (const f of data ?? []) {
      const full = folder ? `${folder}/${f.name}` : f.name
      if (!f.id) out.push(...(await listAll(full))) // a folder
      else
        out.push({
          path: full,
          bytes: Number(f.metadata?.size ?? 0),
          created: Date.parse(f.created_at ?? f.updated_at ?? '') || 0,
        })
    }
    if (!data || data.length < 1000) return out
  }
}

const folderOf = (p: string) => (p.includes('/') ? p.slice(0, p.indexOf('/')) : '(top)')

async function main() {
  console.log(`\n${APPLY ? 'DELETING' : 'DRY RUN (nothing is deleted)'}: ${env.name} ${SHORT}, bucket ${BUCKET}`)

  const used = new Set<string>()
  for (const table of TABLES) collect(await all(table), used)
  if (used.size === 0) fail('Nothing found pointing at a photo. That cannot be right; stopping before anything is deleted.')

  const files = await listAll()
  const now = Date.now()
  const inUse = files.filter((f) => used.has(f.path))
  const recent = files.filter((f) => !used.has(f.path) && now - f.created < RECENT_MS)
  const unused = files
    .filter((f) => !used.has(f.path) && now - f.created >= RECENT_MS)
    .sort((a, b) => b.bytes - a.bytes)
  const missing = [...used].filter((p) => !files.some((f) => f.path === p))
  const sum = (list: StoredFile[]) => list.reduce((n, f) => n + f.bytes, 0)
  const bigInUse = inUse.filter((f) => f.bytes > 300 * 1024)

  const byFolder = new Map<string, { n: number; bytes: number }>()
  for (const f of unused) {
    const k = folderOf(f.path)
    const e = byFolder.get(k) ?? { n: 0, bytes: 0 }
    byFolder.set(k, { n: e.n + 1, bytes: e.bytes + f.bytes })
  }

  console.log(`
Files in storage    ${files.length}, ${size(sum(files))}
In use (kept)       ${inUse.length}, ${size(sum(inUse))}${bigInUse.length ? ` (${bigInUse.length} over 300 KB, ${size(sum(bigInUse))}: shrink them with npm run photos:recompress${PROD ? ' -- --prod' : ''})` : ''}
Uploaded today      ${recent.length}, ${size(sum(recent))} (kept)
Not used            ${unused.length}, ${size(sum(unused))}  ← ${APPLY ? 'deleting' : 'would be deleted'}`)
  if (byFolder.size) {
    console.log(`  by folder         ${[...byFolder].sort((a, b) => b[1].bytes - a[1].bytes).map(([k, v]) => `${k} ${v.n} (${size(v.bytes)})`).join(', ')}`)
  }
  if (unused.length) console.log(`  largest           ${unused.slice(0, 5).map((f) => `${f.path} (${size(f.bytes)})`).join(', ')}`)
  if (missing.length) console.log(`\n! Pointed at but not in storage (${missing.length}), e.g. ${missing.slice(0, 3).join(', ')}`)

  const dir = path.resolve(process.cwd(), 'photo-backups', REF)
  fs.mkdirSync(dir, { recursive: true })
  const listFile = path.join(dir, `unused-${new Date().toISOString().slice(0, 10)}.txt`)
  fs.writeFileSync(listFile, unused.map((f) => `${size(f.bytes).padStart(9)}  ${f.path}`).join('\n') + '\n')
  console.log(`\nFull list: ${path.relative(process.cwd(), listFile)}`)

  if (!APPLY) {
    console.log(`Nothing was deleted. Run again with --apply to delete them.\n`)
    return
  }
  if (!unused.length) {
    console.log('\nNothing to delete.\n')
    return
  }

  let deleted = 0
  const failed: string[] = []
  for (let i = 0; i < unused.length; i += 100) {
    const batch = unused.slice(i, i + 100).map((f) => f.path)
    const { data, error } = await db.storage.from(BUCKET).remove(batch)
    if (error) failed.push(`${batch.length} files: ${error.message}`)
    else deleted += data?.length ?? 0
    process.stdout.write(`\r  deleted ${deleted} of ${unused.length}`)
  }
  console.log(`\n\nDeleted ${deleted} files, ${size(sum(unused))} freed.${failed.length ? `\n! Failed: ${failed.join('; ')}` : ''}\n`)
}

main().catch((e) => fail(e instanceof Error ? e.message : String(e)))
