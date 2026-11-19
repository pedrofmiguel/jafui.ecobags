/**
 * Shrinks the photographs already in storage, in place.
 *
 * Photos uploaded before the backoffice started shrinking them
 * (lib/photo-upload.ts) are phone originals of several MB, and Supabase
 * bills every download of one as egress. This rewrites each photo the site
 * uses at most 2000px on its long side, in the same format and at the same
 * address, so no product, coleção or text has to change.
 *
 *   npm run photos:recompress                     dry run on DEV: what it would shrink; downloads nothing
 *   npm run photos:recompress -- --apply          shrinks them on DEV
 *   npm run photos:recompress -- --prod           dry run on PROD
 *   npm run photos:recompress -- --prod --apply   shrinks them on PROD
 *
 *   --min-kb=300   only photos larger than this many KB (default 300)
 *
 * The rules:
 *  - Only photos something points at: product and variant galleries,
 *    coleção covers and the photos in Textos (Sobre). A photo nothing shows
 *    is left alone rather than downloaded for nothing.
 *  - Each original is saved to photo-backups/<project>/<path> (git-ignored)
 *    before it is replaced. To undo one, upload that file back to the same
 *    path. A backup already there is never overwritten, so a second run
 *    cannot replace the true original with a shrunk copy.
 *  - A photo is only replaced when the new one is at least 15% smaller.
 *  - Safe to stop and run again: a shrunk photo is under the size limit
 *    and skipped.
 *
 * It costs egress once: every photo it shrinks is downloaded one time. The
 * dry run says how much, so it can wait for a new billing period if the
 * project is near its limit.
 *
 * Credentials, as for migrate-dev-to-prod.ts: DEV from .env.migrate.local
 * (DEV_SUPABASE_URL, DEV_SUPABASE_SERVICE_ROLE_KEY) or else the active keys
 * in .env.local; PROD from .env.migrate.local (PROD_SUPABASE_URL,
 * PROD_SUPABASE_SERVICE_ROLE_KEY).
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as fs from 'fs'
import * as path from 'path'
import sharp from 'sharp'

dotenv.config({ path: path.resolve(process.cwd(), '.env.migrate.local') })
// Read second so it never overrides the DEV_ / PROD_ values above.
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

const BUCKET = 'product-images'
const LONG_EDGE = 2000
const QUALITY = 82
const WORTH_IT = 0.85
const CACHE_SECONDS = '31536000'

// ── Options ──────────────────────────────────────────────────
const args = process.argv.slice(2)
const APPLY = args.includes('--apply')
const PROD = args.includes('--prod')
const minKbArg = args.find((a) => a.startsWith('--min-kb='))
const MIN_BYTES = (minKbArg ? Number(minKbArg.split('=')[1]) : 300) * 1024
for (const a of args) {
  if (!['--apply', '--prod'].includes(a) && !a.startsWith('--min-kb=')) fail(`Unknown option ${a}`)
}
if (!Number.isFinite(MIN_BYTES) || MIN_BYTES <= 0) fail('--min-kb needs a number, e.g. --min-kb=300')

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}

const env = PROD
  ? { url: process.env.PROD_SUPABASE_URL, key: process.env.PROD_SUPABASE_SERVICE_ROLE_KEY, name: 'PROD' }
  : process.env.DEV_SUPABASE_URL
    ? { url: process.env.DEV_SUPABASE_URL, key: process.env.DEV_SUPABASE_SERVICE_ROLE_KEY, name: 'DEV' }
    : { url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY, name: 'DEV' }
if (!env.url || !env.key) {
  fail(
    PROD
      ? 'No PROD credentials: set PROD_SUPABASE_URL and PROD_SUPABASE_SERVICE_ROLE_KEY in .env.migrate.local.'
      : 'No DEV credentials: set DEV_SUPABASE_URL and DEV_SUPABASE_SERVICE_ROLE_KEY in .env.migrate.local, or the keys in .env.local.'
  )
}
const URL_BASE = env.url.replace(/\/+$/, '')
/** The project's id, for the backup folder and the log. Never the key. */
const REF = URL_BASE.match(/^https:\/\/([a-z0-9]+)\./)?.[1] ?? 'project'
const PUBLIC_PREFIX = `${URL_BASE}/storage/v1/object/public/${BUCKET}/`
const BACKUP_DIR = path.resolve(process.cwd(), 'photo-backups', REF)

const db: SupabaseClient = createClient(URL_BASE, env.key, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// ── Helpers ──────────────────────────────────────────────────
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`

/** Every row of a table, a thousand at a time. */
async function all(table: string, columns: string): Promise<Row[]> {
  const rows: Row[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(columns).range(from, from + 999)
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...((data ?? []) as Row[]))
    if (!data || data.length < 1000) return rows
  }
}

/** Storage paths of this bucket's photos found anywhere inside a value. */
function collectPaths(v: unknown, into: Set<string>) {
  if (Array.isArray(v)) v.forEach((x) => collectPaths(x, into))
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => collectPaths(x, into))
  else if (typeof v === 'string' && v.startsWith(PUBLIC_PREFIX)) {
    into.add(decodeURIComponent(v.slice(PUBLIC_PREFIX.length).split('?')[0]))
  }
}

/** Size and type of every file in a folder, by file name. */
async function listFolder(folder: string): Promise<Map<string, { size: number; type: string }>> {
  const out = new Map<string, { size: number; type: string }>()
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(BUCKET).list(folder, { limit: 1000, offset })
    if (error) throw new Error(`listing ${folder || '(top)'}: ${error.message}`)
    for (const f of data ?? []) {
      if (!f.id) continue // a sub-folder
      out.set(f.name, { size: Number(f.metadata?.size ?? 0), type: String(f.metadata?.mimetype ?? '') })
    }
    if (!data || data.length < 1000) return out
  }
}

const FORMAT_BY_EXT: Record<string, 'jpeg' | 'png' | 'webp'> = {
  jpg: 'jpeg',
  jpeg: 'jpeg',
  png: 'png',
  webp: 'webp',
}
const TYPE_BY_FORMAT = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const

/** The photo at most LONG_EDGE on its long side, upright, in its own format. */
async function shrink(input: Buffer, format: 'jpeg' | 'png' | 'webp'): Promise<Buffer> {
  // rotate() turns a phone photo upright from its EXIF orientation, which is
  // dropped from the output; without it some photos would come out sideways.
  const img = sharp(input, { failOn: 'none' })
    .rotate()
    .resize({ width: LONG_EDGE, height: LONG_EDGE, fit: 'inside', withoutEnlargement: true })
  if (format === 'jpeg') return img.jpeg({ quality: QUALITY, mozjpeg: true }).toBuffer()
  if (format === 'webp') return img.webp({ quality: QUALITY }).toBuffer()
  // Kept lossless: a PNG may be a cut-out whose transparent edges a lossy
  // palette would band.
  return img.png({ compressionLevel: 9, effort: 10 }).toBuffer()
}

async function withRetries<T>(fn: () => Promise<T>, tries = 4): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn()
    } catch (e) {
      if (i >= tries) throw e
      await new Promise((r) => setTimeout(r, 1000 * 2 ** (i - 1)))
    }
  }
}

async function inBatches<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn))
}

// ── Run ──────────────────────────────────────────────────────
async function main() {
  console.log(`\n${APPLY ? 'SHRINKING' : 'DRY RUN (nothing is downloaded or written)'}: ${env.name} ${REF}, photos over ${Math.round(MIN_BYTES / 1024)} KB`)

  // Every photo something points at.
  const used = new Set<string>()
  const [products, variants, collections, settings] = await Promise.all([
    all('products', 'images'),
    all('product_variants', 'image, images'),
    all('collections', 'image'),
    all('site_settings', 'copy'),
  ])
  collectPaths([products, variants, collections, settings], used)

  // Their sizes, from the folder listings, so the plan costs no downloads.
  const byFolder = new Map<string, string[]>()
  for (const p of used) {
    const folder = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : ''
    byFolder.set(folder, [...(byFolder.get(folder) ?? []), p])
  }
  const files: Array<{ path: string; size: number; type: string; format: 'jpeg' | 'png' | 'webp' }> = []
  const missing: string[] = []
  const unsupported: string[] = []
  let smallAlready = 0
  for (const [folder, paths] of byFolder) {
    const listing = await listFolder(folder)
    for (const p of paths) {
      const meta = listing.get(p.slice(folder ? folder.length + 1 : 0))
      if (!meta) {
        missing.push(p)
        continue
      }
      const format = FORMAT_BY_EXT[p.split('.').pop()?.toLowerCase() ?? '']
      if (!format) {
        unsupported.push(p)
        continue
      }
      if (meta.size <= MIN_BYTES) {
        smallAlready++
        continue
      }
      files.push({ path: p, size: meta.size, type: meta.type, format })
    }
  }
  files.sort((a, b) => b.size - a.size)
  const total = files.reduce((n, f) => n + f.size, 0)

  console.log(`
Photos in use     ${used.size}
Already small     ${smallAlready}
To shrink         ${files.length}, ${mb(total)} in all (this much is downloaded once, as egress)`)
  if (files.length) {
    console.log(`Largest           ${files.slice(0, 5).map((f) => `${f.path} (${mb(f.size)})`).join(', ')}`)
  }
  if (unsupported.length) console.log(`\n! Not JPEG, PNG or WebP, left as they are (${unsupported.length}): ${unsupported.join(', ')}`)
  if (missing.length) console.log(`\n! Pointed at but not in storage (${missing.length}): ${missing.join(', ')}`)

  if (!APPLY) {
    console.log(`\nNothing was downloaded or written. Run again with --apply to shrink them.\n`)
    return
  }
  if (!files.length) {
    console.log('\nNothing to do.\n')
    return
  }

  console.log(`\nOriginals are saved to ${path.relative(process.cwd(), BACKUP_DIR)} before each is replaced.\n`)
  let done = 0
  let before = 0
  let after = 0
  const kept: string[] = []
  const failed: string[] = []

  await inBatches(files, 3, async (f) => {
    try {
      const original = await withRetries(async () => {
        const { data, error } = await db.storage.from(BUCKET).download(f.path)
        if (error || !data) throw new Error(`download: ${error?.message ?? 'no data'}`)
        return Buffer.from(await data.arrayBuffer())
      })
      const smaller = await shrink(original, f.format)
      if (smaller.length > original.length * WORTH_IT) {
        kept.push(f.path)
        return
      }

      const backup = path.join(BACKUP_DIR, f.path)
      fs.mkdirSync(path.dirname(backup), { recursive: true })
      if (!fs.existsSync(backup)) fs.writeFileSync(backup, original)

      await withRetries(async () => {
        const { error } = await db.storage.from(BUCKET).upload(f.path, smaller, {
          upsert: true,
          contentType: TYPE_BY_FORMAT[f.format],
          cacheControl: CACHE_SECONDS,
        })
        if (error) throw new Error(`upload: ${error.message}`)
      })
      before += original.length
      after += smaller.length
    } catch (e) {
      failed.push(`${f.path}: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      done++
      if (done % 10 === 0 || done === files.length) console.log(`  ${done}/${files.length}`)
    }
  })

  const shrunk = files.length - kept.length - failed.length
  console.log(`
Shrunk            ${shrunk}: ${mb(before)} → ${mb(after)}${before ? ` (${Math.round((1 - after / before) * 100)}% less)` : ''}
Left as they were ${kept.length} (would not have come out 15% smaller)`)
  if (failed.length) {
    console.log(`\n✖ ${failed.length} could not be done; run again to retry them:\n  ${failed.join('\n  ')}\n`)
    process.exit(1)
  }
  console.log('\nDone.\n')
}

main().catch((e) => fail(e instanceof Error ? e.message : String(e)))
