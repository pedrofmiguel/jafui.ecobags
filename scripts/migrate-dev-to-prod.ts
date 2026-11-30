/**
 * Copies what the client built on DEV to PROD, in one go:
 *  - the catalogue: product types and their shipping weights, tags,
 *    coleções, products, their variants and tag links, and every photograph
 *    those use;
 *  - shipping: the price brackets by weight and the packaging weight;
 *  - store locations (Onde Estamos), leaving out test entries;
 *  - with --with-texts, the words too: Textos (Sobre and Como Funciona
 *    included), the older Como Funciona fields some pages still read, the
 *    email texts and the pause message, with any photographs in them.
 *
 *   npm run migrate:prod                     dry run: reads both, writes nothing, prints the plan
 *   npm run migrate:prod -- --apply          copies
 *
 *   --with-texts           also copy the texts, emails and pause message, overwriting prod's
 *   --deactivate-missing   hide prod products that are not on dev (is_active = false; nothing is deleted)
 *
 * Credentials, in .env.migrate.local (git-ignored by the .env* rule):
 *   PROD_SUPABASE_URL, PROD_SUPABASE_SERVICE_ROLE_KEY   needed to compare or copy
 *   DEV_SUPABASE_URL,  DEV_SUPABASE_SERVICE_ROLE_KEY    optional: without them, the
 *                                                       active keys in .env.local are dev
 * Without the PROD pair it only inspects dev, read-only.
 *
 * Run supabase/schema.sql on PROD first. It is safe to re-run, and it adds
 * the columns this copies; the script checks and stops if any are missing.
 *
 * The rules, so it can be re-run and real sales on prod are never undone:
 *  - Rows are matched by what identifies them, not by id: a type by name, a
 *    tag, coleção or product by slug, a variant by its product, group and
 *    option. Matches are updated, the rest inserted. Nothing is deleted.
 *  - A product or variant that is switched off on prod stays off: it may
 *    have been sold there. They are listed so you can check.
 *  - Stock never goes up on prod, a product's or a variant's: it keeps the
 *    lower of the two, so a piece sold on prod stays sold.
 *  - A variant prod has but dev no longer does is switched off.
 *  - A shipping bracket is matched by its zone and weight, a store by its name. A
 *    store whose name says "teste" is left out. Brackets and stores that
 *    only prod has are listed and left alone.
 *  - Orders, customers, coupons, admin logins and the site mode (live,
 *    paused, coming soon) are never touched.
 *  - A photograph in dev's storage is copied to prod's at the same path,
 *    and every link to it is rewritten to prod's address.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'

dotenv.config({ path: path.resolve(process.cwd(), '.env.migrate.local') })
// Read second so it never overrides the DEV_ / PROD_ values above.
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

const args = new Set(process.argv.slice(2))
const APPLY = args.has('--apply')
const WITH_TEXTS = args.has('--with-texts')
const DEACTIVATE_MISSING = args.has('--deactivate-missing')
for (const a of args) {
  if (!['--apply', '--with-texts', '--deactivate-missing'].includes(a)) fail(`Unknown option ${a}`)
}

const devEnv = process.env.DEV_SUPABASE_URL
  ? { url: process.env.DEV_SUPABASE_URL, key: process.env.DEV_SUPABASE_SERVICE_ROLE_KEY }
  : { url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY }
const prodEnv = { url: process.env.PROD_SUPABASE_URL, key: process.env.PROD_SUPABASE_SERVICE_ROLE_KEY }

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}
const trim = (u: string) => u.replace(/\/+$/, '')
/** The project's short name, for the log: "abcd…". Never the key. */
const project = (u: string) => (u.match(/^https:\/\/([a-z0-9]{4})/)?.[1] ?? '?') + '…'
const connect = (url: string, key: string) =>
  createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

if (!devEnv.url || !devEnv.key) fail('No DEV credentials: set DEV_SUPABASE_URL and DEV_SUPABASE_SERVICE_ROLE_KEY in .env.migrate.local.')
const DEV_URL = trim(devEnv.url)
const dev = connect(DEV_URL, devEnv.key)
const hasProd = Boolean(prodEnv.url && prodEnv.key)
const PROD_URL = hasProd ? trim(prodEnv.url!) : ''
const prod = hasProd ? connect(PROD_URL, prodEnv.key!) : null
if (hasProd && PROD_URL === DEV_URL) fail('DEV and PROD point at the same project. Check .env.migrate.local.')
if (APPLY && !hasProd) fail('--apply needs PROD_SUPABASE_URL and PROD_SUPABASE_SERVICE_ROLE_KEY in .env.migrate.local.')

const DEV_FILES = `${DEV_URL}/storage/v1/object/public/`
const PROD_FILES = `${PROD_URL}/storage/v1/object/public/`

/** Every row of a table, a thousand at a time. */
async function all(db: SupabaseClient, table: string, columns = '*'): Promise<Row[]> {
  const rows: Row[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(columns).range(from, from + 999)
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...((data ?? []) as Row[]))
    if (!data || data.length < 1000) return rows
  }
}

// ── What is copied, column by column ─────────────────────────
// Listed rather than "*", so leftover columns from old migrations on dev
// never reach prod.
const COLUMNS = {
  product_categories: ['name', 'name_en', 'weight_g', 'sort_order'],
  tags: ['name', 'name_en', 'slug', 'type'],
  collections: ['name', 'slug', 'description', 'description_en', 'image', 'is_active', 'is_featured', 'sort_order', 'accent_color'],
  products: ['name', 'name_en', 'slug', 'description', 'description_en', 'price', 'images', 'is_active', 'stock', 'is_surprise', 'is_featured', 'category_id', 'collection_id', 'created_at'],
  product_variants: ['product_id', 'type', 'label', 'value', 'stock', 'price_modifier', 'image', 'images', 'color', 'category_id', 'is_active'],
  shipping_rates: ['zone', 'max_weight_g', 'price', 'sort_order'],
  store_locations: ['name', 'address', 'maps_query', 'lat', 'lng', 'website'],
} as const

/** site_settings, row 1: shipping, always copied. */
const SETTINGS_SHIPPING = ['shipping_packaging_weight_g'] as const
/**
 * site_settings, row 1: the words, copied with --with-texts. `copy` is
 * Textos with Sobre and Como Funciona; the hiw_ fields are Como Funciona's
 * older home, which the page still falls back to. site_mode and is_paused
 * are never copied: they would take the live shop offline.
 */
const SETTINGS_TEXT = [
  'copy',
  'pause_title', 'pause_message',
  'email_pending_subject', 'email_pending_body',
  'email_approved_subject', 'email_approved_body',
  'email_declined_subject', 'email_declined_body',
  'email_sent_subject', 'email_sent_body',
  'email_processing_subject', 'email_processing_body',
  'email_returned_subject', 'email_returned_body',
  'hiw_intro', 'hiw_closing',
  'hiw_step1_title', 'hiw_step1_body', 'hiw_step2_title', 'hiw_step2_body',
  'hiw_step3_title', 'hiw_step3_body', 'hiw_step4_title', 'hiw_step4_body',
] as const

/** A test entry, left on dev: "Mercado Teste", "Produto teste 1", "test product in English". */
const isTest = (name: unknown) => /\bteste?s?\b/i.test(String(name ?? ''))
const storeKey = (r: Row) => String(r.name ?? '').trim().toLowerCase()

const pick = (row: Row, cols: readonly string[]) => Object.fromEntries(cols.map((c) => [c, row[c] ?? null]))
const same = (a: Row, b: Row, cols: readonly string[]) =>
  cols.every((c) => JSON.stringify(a[c] ?? null) === JSON.stringify(b[c] ?? null))
const variantKey = (v: Row) => `${v.type ?? ''}\u0000${String(v.value ?? '').trim().toLowerCase()}`

/**
 * Pairs a product's dev variants with its prod ones: same group and option,
 * each prod variant used once, since two one-of-a-kind pieces can both be
 * "Azul". What prod has left over is no longer on dev.
 *
 * One that is on comes first: prod can hold the same option twice, an old
 * one switched off and the one for sale, and pairing with the old one would
 * keep that off and switch the one for sale off too. Rows come back in no
 * set order, so this must not be left to chance.
 */
function pairVariants(ours: Row[], theirs: Row[]) {
  const free = [...theirs]
  const pairs = ours.map((v) => {
    const on = free.findIndex((t) => variantKey(t) === variantKey(v) && t.is_active !== false)
    const i = on >= 0 ? on : free.findIndex((t) => variantKey(t) === variantKey(v))
    return { v, match: i >= 0 ? free.splice(i, 1)[0] : undefined }
  })
  return { pairs, leftover: free }
}

// ── Photographs ──────────────────────────────────────────────
const isDevFile = (v: unknown): v is string => typeof v === 'string' && v.startsWith(DEV_FILES)
const toProd = <T>(v: T): T => (isDevFile(v) ? ((PROD_FILES + v.slice(DEV_FILES.length)) as T) : v)
function rewriteDeep<T>(v: T): T {
  if (Array.isArray(v)) return v.map(rewriteDeep) as T
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, rewriteDeep(x)])) as T
  return toProd(v)
}
function collectFiles(v: unknown, into: Set<string>) {
  if (Array.isArray(v)) v.forEach((x) => collectFiles(x, into))
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => collectFiles(x, into))
  else if (isDevFile(v)) into.add(v)
}
function fileParts(url: string) {
  const rest = url.slice(DEV_FILES.length).split('?')[0]
  const bucket = rest.split('/')[0]
  return { rest, bucket, objectPath: decodeURIComponent(rest.slice(bucket.length + 1)) }
}
async function inBatches<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn))
}

/** The reason under a network error ("fetch failed" says nothing): ECONNRESET, a timeout… */
function reason(e: unknown): string {
  const err = e as { message?: string; originalError?: { cause?: { code?: string; message?: string } }; cause?: { code?: string; message?: string } }
  const cause = err?.originalError?.cause ?? err?.cause
  return [err?.message ?? String(e), cause?.code ?? cause?.message].filter(Boolean).join(' — ')
}

/** Tries again after 1, 2 and 4 seconds: a dropped connection is usually gone by then. */
async function withRetries(fn: () => Promise<void>, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      return await fn()
    } catch (e) {
      if (i >= tries) throw e
      await new Promise((r) => setTimeout(r, 1000 * 2 ** (i - 1)))
    }
  }
}

// ── Run ──────────────────────────────────────────────────────
async function main() {
  console.log(`\n${APPLY ? 'COPYING' : 'DRY RUN (nothing is written)'}: dev ${project(DEV_URL)} → ${hasProd ? `prod ${project(PROD_URL)}` : 'no prod credentials, inspecting dev only'}`)
  if (WITH_TEXTS) console.log('Including the texts, emails and pause message (--with-texts).')

  // Prod must have every column this copies.
  if (prod) {
    const needed: Record<string, string> = {
      product_categories: 'id, ' + COLUMNS.product_categories.join(', '),
      tags: 'id, ' + COLUMNS.tags.join(', '),
      collections: 'id, ' + COLUMNS.collections.join(', '),
      products: 'id, ' + COLUMNS.products.join(', '),
      product_variants: 'id, ' + COLUMNS.product_variants.join(', '),
      product_tags: 'product_id, tag_id',
      orders: 'id, country, region',
      shipping_rates: 'id, ' + COLUMNS.shipping_rates.join(', '),
      store_locations: 'id, ' + COLUMNS.store_locations.join(', '),
      site_settings: ['id', ...SETTINGS_SHIPPING, ...SETTINGS_TEXT].join(', '),
    }
    const missing: string[] = []
    for (const [table, cols] of Object.entries(needed)) {
      const { error } = await prod.from(table).select(cols).limit(1)
      if (error) missing.push(`${table}: ${error.message}`)
    }
    if (missing.length) {
      const message = `PROD is missing parts of the schema. Run supabase/schema.sql on PROD (SQL editor) before copying.\n  ${missing.join('\n  ')}`
      // A dry run still shows the plan; only copying needs the schema in place.
      if (APPLY) fail(message)
      console.log(`\n! ${message}`)
    }
    const { error: bucketError } = await prod.storage.getBucket('product-images')
    if (bucketError) fail(`PROD has no product-images bucket (${bucketError.message}). Run supabase/schema.sql on PROD first.`)
  }

  const settingsColumns = [...SETTINGS_SHIPPING, ...(WITH_TEXTS ? SETTINGS_TEXT : [])]
  const settingsOf = async (db: SupabaseClient): Promise<Row> => {
    const { data, error } = await db.from('site_settings').select(settingsColumns.join(', ')).eq('id', 1).maybeSingle()
    if (error) throw new Error(`site_settings: ${error.message}`)
    return (data ?? {}) as Row
  }

  const [dCats, dTags, dCols, dProductsAll, dVariantsAll, dLinks, dRates, dStoresAll, dSettings] = await Promise.all([
    all(dev, 'product_categories'),
    all(dev, 'tags'),
    all(dev, 'collections'),
    all(dev, 'products'),
    all(dev, 'product_variants'),
    all(dev, 'product_tags'),
    all(dev, 'shipping_rates'),
    all(dev, 'store_locations'),
    settingsOf(dev),
  ])

  const [pCats, pTags, pCols, pProducts, pVariants, pRates, pStores, pSettings] = prod
    ? await Promise.all([
        all(prod, 'product_categories'),
        all(prod, 'tags'),
        all(prod, 'collections'),
        all(prod, 'products'),
        all(prod, 'product_variants'),
        all(prod, 'shipping_rates'),
        all(prod, 'store_locations'),
        settingsOf(prod),
      ])
    : [[], [], [], [], [], [], [], {} as Row]

  // Test products stay on dev, with their variants (and so their tag links,
  // which are carried by the product).
  const testProducts = dProductsAll.filter((r) => isTest(r.name))
  const testIds = new Set(testProducts.map((r) => r.id))
  const dProducts = dProductsAll.filter((r) => !testIds.has(r.id))
  const dVariants = dVariantsAll.filter((v) => !testIds.has(v.product_id))

  // ── The plan ──
  const byKey = (rows: Row[], key: string) => new Map(rows.map((r) => [r[key], r]))
  const pCatByName = byKey(pCats, 'name')
  const pTagBySlug = byKey(pTags, 'slug')
  const pColBySlug = byKey(pCols, 'slug')
  const pProdBySlug = byKey(pProducts, 'slug')
  const dCatById = byKey(dCats, 'id')
  const dColById = byKey(dCols, 'id')
  const dProdById = byKey(dProducts, 'id')

  const tally = (dRows: Row[], match: (r: Row) => Row | undefined, cols: readonly string[], prep: (r: Row) => Row) => {
    const out = { added: [] as Row[], changed: [] as Row[], unchanged: 0 }
    for (const r of dRows) {
      const p = match(r)
      if (!p) out.added.push(r)
      else if (!same(prep(r), p, cols)) out.changed.push(r)
      else out.unchanged++
    }
    return out
  }

  // Ids on dev mean nothing on prod: a reference is carried by the row it points to.
  const remapCat = (id: string | null) => (id ? pCatByName.get(dCatById.get(id)?.name)?.id ?? `(new type ${dCatById.get(id)?.name})` : null)
  const remapCol = (id: string | null) => (id ? pColBySlug.get(dColById.get(id)?.slug)?.id ?? `(new coleção ${dColById.get(id)?.slug})` : null)

  const cats = tally(dCats, (r) => pCatByName.get(r.name), COLUMNS.product_categories, (r) => r)
  const tags = tally(dTags, (r) => pTagBySlug.get(r.slug), COLUMNS.tags, (r) => r)
  const cols = tally(dCols, (r) => pColBySlug.get(r.slug), COLUMNS.collections, (r) => ({ ...r, image: toProd(r.image) }))
  const keptOff: string[] = []
  const productRow = (r: Row) => {
    const p = pProdBySlug.get(r.slug)
    const row: Row = { ...r, images: rewriteDeep(r.images ?? []), category_id: remapCat(r.category_id), collection_id: remapCol(r.collection_id) }
    // Off on prod stays off: it may have been sold there.
    if (p && p.is_active === false && r.is_active) row.is_active = false
    if (p) row.stock = Math.min(p.stock ?? 1, r.stock ?? 1)
    return row
  }
  const products = tally(dProducts, (r) => pProdBySlug.get(r.slug), COLUMNS.products.filter((c) => c !== 'created_at'), productRow)
  for (const r of dProducts) {
    const p = pProdBySlug.get(r.slug)
    if (p && p.is_active === false && r.is_active) keptOff.push(r.slug)
  }
  const prodOnly = pProducts.filter((p) => !dProducts.some((d) => d.slug === p.slug))

  // Variants, per product.
  const pVariantsByProduct = new Map<string, Row[]>()
  for (const v of pVariants) pVariantsByProduct.set(v.product_id, [...(pVariantsByProduct.get(v.product_id) ?? []), v])
  let variantsAdded = 0
  let variantsChanged = 0
  let variantsOff = 0
  const stockKept: string[] = []
  for (const d of dProducts) {
    const p = pProdBySlug.get(d.slug)
    const theirs = p ? pVariantsByProduct.get(p.id) ?? [] : []
    const { pairs, leftover } = pairVariants(dVariants.filter((v) => v.product_id === d.id), theirs)
    for (const { v, match } of pairs) {
      if (!match) variantsAdded++
      else {
        if (match.stock < v.stock) stockKept.push(`${d.slug} · ${v.value}: prod ${match.stock}, dev ${v.stock}`)
        variantsChanged++
      }
    }
    variantsOff += leftover.filter((t) => t.is_active !== false).length
  }

  // Shipping: brackets by zone and weight, and the packaging weight added
  // to every parcel. A bracket from before zones is mainland Portugal's.
  const rateKey = (r: Row) => `${r.zone ?? 'PT_CONT'}|${r.max_weight_g}`
  const pRateByKey = new Map(pRates.map((r) => [rateKey(r), r]))
  const rates = tally(dRates, (r) => pRateByKey.get(rateKey(r)), COLUMNS.shipping_rates, (r) => r)
  const prodOnlyRates = pRates.filter((p) => !dRates.some((d) => rateKey(d) === rateKey(p)))
  const packaging = {
    dev: dSettings.shipping_packaging_weight_g ?? null,
    prod: pSettings.shipping_packaging_weight_g ?? null,
  }

  // Store locations, by name, without the test ones.
  const dStores = dStoresAll.filter((r) => !isTest(r.name))
  const testStores = dStoresAll.filter((r) => isTest(r.name))
  const pStoreByName = new Map(pStores.map((r) => [storeKey(r), r]))
  const stores = tally(dStores, (r) => pStoreByName.get(storeKey(r)), COLUMNS.store_locations, (r) => r)
  const prodOnlyStores = pStores.filter((p) => !dStores.some((d) => storeKey(d) === storeKey(p)))

  // The words: which of the fields would change on prod.
  const textChanges = WITH_TEXTS
    ? SETTINGS_TEXT.filter((c) => dSettings[c] != null && JSON.stringify(rewriteDeep(dSettings[c])) !== JSON.stringify(pSettings[c] ?? null))
    : []

  // Photographs.
  const files = new Set<string>()
  collectFiles(dProducts.map((r) => r.images), files)
  collectFiles(dVariants.map((r) => [r.image, r.images]), files)
  collectFiles(dCols.map((r) => r.image), files)
  if (WITH_TEXTS) collectFiles(SETTINGS_TEXT.map((c) => dSettings[c]), files)
  const fileList = [...files]
  const toCopy: string[] = []
  const unsure: string[] = []
  if (prod) {
    // Storage answers 400 or 404 for a file that is not there. Anything else
    // (a time-out, a rate limit) says nothing either way, so it is asked again
    // and, if it still will not say, copied anyway: copying a file prod
    // already has is harmless.
    await inBatches(fileList, 4, async (url) => {
      const target = PROD_FILES + fileParts(url).rest
      for (let i = 1; i <= 3; i++) {
        const status = await fetch(target, { method: 'HEAD' }).then((r) => r.status, () => 0)
        if (status >= 200 && status < 300) return
        if (status === 400 || status === 404) return void toCopy.push(url)
        await new Promise((r) => setTimeout(r, 800 * i))
      }
      toCopy.push(url)
      unsure.push(url)
    })
  } else toCopy.push(...fileList)
  const elsewhere = new Set<string>()
  const noteElsewhere = (v: unknown) => {
    if (typeof v !== 'string' || !/^https?:\/\//.test(v)) return
    if (v.startsWith(DEV_FILES) || (hasProd && v.startsWith(PROD_FILES))) return
    elsewhere.add(new URL(v).host)
  }
  dProducts.forEach((r) => (r.images ?? []).forEach(noteElsewhere))
  dCols.forEach((r) => noteElsewhere(r.image))

  // ── Report ──
  const names = (rows: Row[], key: string, max = 12) =>
    rows.length ? ` — ${rows.slice(0, max).map((r) => r[key]).join(', ')}${rows.length > max ? `, +${rows.length - max} more` : ''}` : ''
  console.log(`
Dev holds ${dProducts.length} products (${dProducts.filter((p) => p.is_active).length} live), ${dVariants.length} variants, ${dCols.length} coleções, ${dCats.length} product types, ${dTags.length} tags.
${prod ? `Prod holds ${pProducts.length} products, ${pVariants.length} variants, ${pCols.length} coleções.` : ''}
Product types   new ${cats.added.length}, changed ${cats.changed.length}, same ${cats.unchanged}${names(cats.added, 'name')}
Tags            new ${tags.added.length}, changed ${tags.changed.length}, same ${tags.unchanged}
Coleções        new ${cols.added.length}, changed ${cols.changed.length}, same ${cols.unchanged}${names(cols.added, 'name')}
Products        new ${products.added.length}, changed ${products.changed.length}, same ${products.unchanged}${names(products.added, 'name')}${testProducts.length ? `; left out as tests: ${testProducts.map((r) => r.name).join(', ')}` : ''}
Variants        new ${variantsAdded}, updated ${variantsChanged}, switched off on prod (no longer on dev) ${variantsOff}
Photographs     ${fileList.length} used, ${toCopy.length} to copy to prod${elsewhere.size ? `; also links to ${[...elsewhere].join(', ')}, left as they are` : ''}
Shipping        brackets new ${rates.added.length}, changed ${rates.changed.length}, same ${rates.unchanged}; packaging weight ${packaging.dev ?? '—'} g${hasProd ? (packaging.dev === packaging.prod ? ' (same)' : ` (prod has ${packaging.prod ?? '—'} g)`) : ''}
Stores          new ${stores.added.length}, changed ${stores.changed.length}, same ${stores.unchanged}${names(stores.added, 'name')}${testStores.length ? `; left out as tests: ${testStores.map((r) => r.name).join(', ')}` : ''}
Texts           ${WITH_TEXTS ? (textChanges.length ? `${textChanges.length} of ${SETTINGS_TEXT.length} fields change on prod: ${textChanges.join(', ')}` : 'the same on both') : 'not copied (add --with-texts)'}`)
  // A handful left to copy (an earlier run stopped part-way): name them, with
  // their size, since a very large file is the usual reason one will not go.
  if (hasProd && toCopy.length > 0 && toCopy.length <= 10) {
    const sized = await Promise.all(
      toCopy.map(async (url) => {
        const bytes = Number((await fetch(url, { method: 'HEAD' })).headers.get('content-length') ?? 0)
        return `${fileParts(url).objectPath} (${bytes ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : 'size unknown'}${unsure.includes(url) ? ', prod would not say whether it has it' : ''})`
      })
    )
    console.log(`\nPhotographs still to copy:\n  ${sized.join('\n  ')}`)
    const { data: bucket } = await prod!.storage.getBucket('product-images')
    const limit = bucket?.file_size_limit
    console.log(`  Prod's product-images bucket: ${limit ? `files up to ${(Number(limit) / 1024 / 1024).toFixed(0)} MB` : 'no size limit of its own (the project-wide limit applies)'}.`)
  }
  if (prodOnlyRates.length) console.log(`\n! Shipping brackets only prod has, left as they are (check them in Admin → Envios): ${prodOnlyRates.map((r) => `${r.zone ?? 'PT_CONT'} up to ${r.max_weight_g} g`).join(', ')}`)
  if (prodOnlyStores.length) console.log(`\n! Stores only prod has, left as they are (check them in Admin → Lojas): ${prodOnlyStores.map((r) => r.name).join(', ')}`)
  if (keptOff.length) console.log(`\n! Off on prod, live on dev — kept off (switch on in Admin if they are really for sale):\n  ${keptOff.join(', ')}`)
  if (stockKept.length) console.log(`\n! Prod has less stock than dev — prod's lower stock is kept:\n  ${stockKept.join('\n  ')}`)
  if (prodOnly.length) {
    console.log(`\n! On prod but not on dev (${prodOnly.length}): ${prodOnly.map((p) => `${p.slug}${p.is_active ? '' : ' (off)'}`).join(', ')}`)
    console.log(DEACTIVATE_MISSING ? '  These will be switched off.' : '  Left as they are. Add --deactivate-missing to switch them off.')
  }

  if (!APPLY) {
    console.log(`\nNothing was written. ${hasProd ? 'Run again with --apply to copy.' : 'Add the PROD keys to .env.migrate.local to compare with prod.'}\n`)
    return
  }
  const db = prod!

  // ── Copy ──
  // Photographs first, and all of them, before any row is written: a product
  // on prod must never point at a photograph prod does not have. Each one is
  // retried on a dropped connection; if any still fail, nothing else is
  // written and a re-run picks up where this left off.
  console.log(`\nCopying ${toCopy.length} photographs…`)
  let copied = 0
  const failed: string[] = []
  await inBatches(toCopy, 3, async (url) => {
    const { bucket, objectPath } = fileParts(url)
    try {
      await withRetries(async () => {
        const { data, error } = await dev.storage.from(bucket).download(objectPath)
        if (error || !data) throw Object.assign(new Error(`download: ${error?.message ?? 'no data'}`), { originalError: (error as { originalError?: unknown })?.originalError })
        const { error: up } = await db.storage.from(bucket).upload(objectPath, data, {
          contentType: data.type || undefined,
          cacheControl: '31536000',
          upsert: false,
        })
        // Already there: an earlier run got it across.
        if (up && !/exists|duplicate/i.test(up.message)) throw Object.assign(new Error(`upload: ${up.message}`), { originalError: (up as { originalError?: unknown }).originalError })
      })
      copied++
      if (copied % 10 === 0 || copied === toCopy.length) console.log(`  ${copied}/${toCopy.length}`)
    } catch (e) {
      failed.push(`${objectPath}: ${reason(e)}`)
    }
  })
  if (failed.length) {
    fail(
      `${failed.length} of ${toCopy.length} photographs could not be copied, after 4 tries each:\n  ${failed.join('\n  ')}\n\n` +
        `Nothing else was written to prod. Run the same command again: the ${copied} photographs already copied are skipped.`
    )
  }
  console.log(`  All ${toCopy.length} copied.`)

  const must = <T>(r: { data: T; error: { message: string } | null }, what: string) => {
    if (r.error) throw new Error(`${what}: ${r.error.message}`)
    return r.data
  }

  console.log('Product types, tags, coleções…')
  if (dCats.length) must(await db.from('product_categories').upsert(dCats.map((r) => pick(r, COLUMNS.product_categories)), { onConflict: 'name' }), 'product types')
  if (dTags.length) must(await db.from('tags').upsert(dTags.map((r) => pick(r, COLUMNS.tags)), { onConflict: 'slug' }), 'tags')
  if (dCols.length) must(await db.from('collections').upsert(dCols.map((r) => pick({ ...r, image: toProd(r.image) }, COLUMNS.collections)), { onConflict: 'slug' }), 'coleções')

  // Prod's own ids now exist for everything the products point at.
  const catId = byKey(await all(db, 'product_categories', 'id, name'), 'name')
  const tagId = byKey(await all(db, 'tags', 'id, slug'), 'slug')
  const colId = byKey(await all(db, 'collections', 'id, slug'), 'slug')

  console.log('Products…')
  const productRows = dProducts.map((r) => {
    const p = pProdBySlug.get(r.slug)
    return pick(
      {
        ...r,
        images: rewriteDeep(r.images ?? []),
        category_id: r.category_id ? catId.get(dCatById.get(r.category_id)?.name)?.id ?? null : null,
        collection_id: r.collection_id ? colId.get(dColById.get(r.collection_id)?.slug)?.id ?? null : null,
        is_active: p && p.is_active === false ? false : r.is_active,
        // Sold on prod stays sold.
        stock: p ? Math.min(p.stock ?? 1, r.stock ?? 1) : r.stock ?? 1,
        // A product already on prod keeps its own date, so the Loja's order does not jump.
        created_at: p?.created_at ?? r.created_at,
      },
      COLUMNS.products
    )
  })
  if (productRows.length) must(await db.from('products').upsert(productRows, { onConflict: 'slug' }), 'products')
  const prodId = byKey(await all(db, 'products', 'id, slug'), 'slug')

  console.log('Variants…')
  const freshVariants = await all(db, 'product_variants')
  const inserts: Row[] = []
  const updates: Row[] = []
  const switchOff: string[] = []
  for (const d of dProducts) {
    const pid = prodId.get(d.slug)?.id
    if (!pid) continue
    const theirs = freshVariants.filter((v) => v.product_id === pid)
    const { pairs, leftover } = pairVariants(dVariants.filter((v) => v.product_id === d.id), theirs)
    for (const { v, match } of pairs) {
      const row = pick(
        {
          ...v,
          product_id: pid,
          image: toProd(v.image),
          images: rewriteDeep(v.images ?? []),
          category_id: v.category_id ? catId.get(dCatById.get(v.category_id)?.name)?.id ?? null : null,
        },
        COLUMNS.product_variants
      )
      if (match) {
        updates.push({
          id: match.id,
          ...row,
          stock: Math.min(match.stock ?? 0, v.stock ?? 0),
          is_active: match.is_active !== false && v.is_active !== false,
        })
      } else inserts.push(row)
    }
    for (const t of leftover) if (t.is_active !== false) switchOff.push(t.id)
  }
  if (updates.length) must(await db.from('product_variants').upsert(updates, { onConflict: 'id' }), 'variant updates')
  if (inserts.length) must(await db.from('product_variants').insert(inserts), 'new variants')
  if (switchOff.length) must(await db.from('product_variants').update({ is_active: false }).in('id', switchOff), 'variants switched off')

  console.log('Tag links…')
  const wanted = new Set<string>()
  for (const l of dLinks) {
    const pid = prodId.get(dProdById.get(l.product_id)?.slug)?.id
    const tid = tagId.get(dTags.find((t) => t.id === l.tag_id)?.slug)?.id
    if (pid && tid) wanted.add(`${pid}|${tid}`)
  }
  const migrated = new Set(dProducts.map((d) => prodId.get(d.slug)?.id).filter(Boolean))
  const have = new Set((await all(db, 'product_tags')).filter((l) => migrated.has(l.product_id)).map((l) => `${l.product_id}|${l.tag_id}`))
  const add = [...wanted].filter((k) => !have.has(k)).map((k) => ({ product_id: k.split('|')[0], tag_id: k.split('|')[1] }))
  if (add.length) must(await db.from('product_tags').insert(add), 'tag links')
  for (const k of [...have].filter((k) => !wanted.has(k))) {
    const [product_id, tag_id] = k.split('|')
    must(await db.from('product_tags').delete().eq('product_id', product_id).eq('tag_id', tag_id), 'old tag link')
  }

  if (DEACTIVATE_MISSING && prodOnly.length) {
    console.log('Switching off prod-only products…')
    must(await db.from('products').update({ is_active: false }).in('id', prodOnly.map((p) => p.id)), 'prod-only products')
  }

  console.log('Shipping…')
  if (dRates.length) must(await db.from('shipping_rates').upsert(dRates.map((r) => pick(r, COLUMNS.shipping_rates)), { onConflict: 'zone,max_weight_g' }), 'shipping brackets')

  console.log('Stores…')
  for (const r of dStores) {
    const row = pick(r, COLUMNS.store_locations)
    const match = pStoreByName.get(storeKey(r))
    if (match) must(await db.from('store_locations').update(row).eq('id', match.id), `store ${r.name}`)
    else must(await db.from('store_locations').insert(row), `store ${r.name}`)
  }

  // One update for row 1: the packaging weight always, the words with --with-texts.
  const settings: Row = {}
  if (packaging.dev != null) settings.shipping_packaging_weight_g = packaging.dev
  if (WITH_TEXTS) {
    console.log('Texts, emails and pause message…')
    for (const c of SETTINGS_TEXT) if (dSettings[c] != null) settings[c] = rewriteDeep(dSettings[c])
  }
  if (Object.keys(settings).length) {
    must(await db.from('site_settings').update({ ...settings, updated_at: new Date().toISOString() }).eq('id', 1), 'site settings')
  }

  console.log(`\n✔ Done. Prod now has ${(await all(db, 'products', 'id')).length} products. Open the prod site and the Admin to check.\n`)
}

main().catch((e) => fail(e instanceof Error ? e.message : String(e)))
