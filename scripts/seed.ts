import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'
import * as fs from 'fs'

const envPath = path.resolve(process.cwd(), '.env.local')
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath })
} else {
  dotenv.config()
}

const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!serviceKey) {
  console.error('❌ Missing SUPABASE_SERVICE_ROLE_KEY in .env.local')
  console.error('   Go to Supabase → Settings → API → service_role key')
  process.exit(1)
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  serviceKey,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

/**
 * Seeded rows carry no photograph at all.
 *
 * This used to hand back a picsum.photos URL, but that host is no longer in
 * next.config's remotePatterns, so every seeded image would fail to load and
 * look like a bug rather than an empty slot. The shop already draws a grey
 * well wherever a photograph is missing, which is exactly how the design
 * shows an unfilled one.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept so the existing call sites still compile
function img(..._args: [seed: number, w?: number, h?: number]): string {
  return ''
}

// ── Tags ───────────────────────────────────────────────────────────────────

const TAGS = [
  { name: 'Tote',      slug: 'tote' },
  { name: 'Bags',      slug: 'bags' },
  { name: 'Crossbody', slug: 'crossbody' },
  { name: 'Clutch',    slug: 'clutch' },
  { name: 'Backpack',  slug: 'backpack' },
  { name: 'Wallet',    slug: 'wallet' },
  { name: 'Upcycled',  slug: 'upcycled' },
  { name: 'Limited',   slug: 'limited' },
  { name: 'Colourful', slug: 'colourful' },
  { name: 'Seasonal',  slug: 'seasonal' },
  { name: 'Market',    slug: 'market' },
  { name: 'Evening',   slug: 'evening' },
  { name: 'Travel',    slug: 'travel' },
  { name: 'Surprise',  slug: 'surprise' },
]

// ── Products ───────────────────────────────────────────────────────────────
// Covers: size-only, color-only, size+color, surprise, many options,
//         out-of-stock variants, no variants (one-off), high/low price range.

type VariantType = 'color' | 'surprise'
interface Variant {
  type: VariantType
  label: string
  value: string
  stock: number
  price_modifier: number
}

const PRODUCTS: {
  name: string
  description: string
  price: number
  images: string[]
  is_surprise: boolean
  tags: string[]
  variants: (Variant & { image?: string })[]
}[] = [
  {
    name: 'The Classic Tote',
    description:
      'Our most versatile shape, cut from rescued upholstery fabric. Carries everything from a laptop to a full market shop. Fully lined with cotton, reinforced handles.',
    price: 45,
    images: [img(1)],
    is_surprise: false,
    tags: ['Tote', 'Upcycled', 'Market'],
    variants: [
      { type: 'color', label: 'Fabric', value: 'Olive Velvet',  stock: 6, price_modifier: 0, image: img(50) },
      { type: 'color', label: 'Fabric', value: 'Cream Linen',   stock: 5, price_modifier: 0, image: img(51) },
      { type: 'color', label: 'Fabric', value: 'Burnt Sienna',  stock: 4, price_modifier: 0, image: img(52) },
      { type: 'color', label: 'Fabric', value: 'Dusty Rose',    stock: 2, price_modifier: 0, image: img(53) },
    ],
  },
  {
    name: 'Curtain Crossbody',
    description:
      'Salvaged linen curtains become this adjustable crossbody. Zip closure, one interior pocket, brass hardware. The faded print is part of the story.',
    price: 38,
    images: [img(4)],
    is_surprise: false,
    tags: ['Bags', 'Crossbody', 'Upcycled'],
    variants: [
      { type: 'color', label: 'Fabric', value: 'Faded Floral',   stock: 5, price_modifier: 0, image: img(54) },
      { type: 'color', label: 'Fabric', value: 'Dusty Stripe',   stock: 3, price_modifier: 0, image: img(55) },
      { type: 'color', label: 'Fabric', value: 'Terracotta Grid',stock: 4, price_modifier: 0, image: img(56) },
      { type: 'color', label: 'Fabric', value: 'Sage Linen',     stock: 2, price_modifier: 0, image: img(57) },
      { type: 'color', label: 'Fabric', value: 'Navy Damask',    stock: 0, price_modifier: 0, image: img(58) },
    ],
  },
  {
    name: 'Tapestry Bucket Bag',
    description:
      'Woven tapestry rescued from an estate sale in Braga. Every thread has decades of history. Leather handles, drawstring top.',
    price: 68,
    images: [img(7)],
    is_surprise: false,
    tags: ['Bags', 'Limited', 'Upcycled', 'Colourful'],
    variants: [
      { type: 'color', label: 'Tapestry', value: 'Earth & Rust', stock: 2, price_modifier: 0, image: img(59) },
      { type: 'color', label: 'Tapestry', value: 'Blue & Gold',  stock: 1, price_modifier: 0, image: img(60) },
      { type: 'color', label: 'Tapestry', value: 'Forest Green', stock: 1, price_modifier: 0, image: img(61) },
    ],
  },
  {
    name: 'Velvet Clutch',
    description:
      'Evening clutch from sofa velvet. Magnetic snap closure. Fits your phone, cards, and keys — nothing more.',
    price: 28,
    images: [img(10)],
    is_surprise: false,
    tags: ['Clutch', 'Bags', 'Evening'],
    variants: [
      { type: 'color', label: 'Colour', value: 'Burgundy',     stock: 5, price_modifier: 0, image: img(62) },
      { type: 'color', label: 'Colour', value: 'Forest Green', stock: 4, price_modifier: 0, image: img(63) },
      { type: 'color', label: 'Colour', value: 'Midnight Blue',stock: 3, price_modifier: 0, image: img(64) },
      { type: 'color', label: 'Colour', value: 'Dusty Lilac',  stock: 3, price_modifier: 0, image: img(65) },
      { type: 'color', label: 'Colour', value: 'Warm Ochre',   stock: 2, price_modifier: 0, image: img(66) },
      { type: 'color', label: 'Colour', value: 'Charcoal',     stock: 4, price_modifier: 0, image: img(67) },
    ],
  },
  {
    name: 'Canvas Market Tote',
    description:
      'From old awning canvas — stiff, wide, built to last. No frills, no apologies. The bag you actually use every day.',
    price: 42,
    images: [img(12)],
    is_surprise: false,
    tags: ['Tote', 'Market', 'Upcycled'],
    variants: [
      { type: 'color', label: 'Canvas', value: 'Natural',     stock: 8, price_modifier: 0, image: img(68) },
      { type: 'color', label: 'Canvas', value: 'Washed Ecru', stock: 6, price_modifier: 0, image: img(69) },
      { type: 'color', label: 'Canvas', value: 'Charcoal',    stock: 5, price_modifier: 0, image: img(70) },
      { type: 'color', label: 'Canvas', value: 'Terracotta',  stock: 3, price_modifier: 0, image: img(71) },
    ],
  },
  {
    name: 'The Surprise Bag',
    description:
      "We pick the fabric, you get a one-of-a-kind piece. Every bag is cut from whatever beautiful material we're working with that week. No returns — that's part of the deal.",
    price: 32,
    images: [img(15)],
    is_surprise: true,
    tags: ['Bags', 'Upcycled', 'Surprise', 'Limited'],
    variants: [
      { type: 'surprise', label: 'Option', value: 'Classic', stock: 10, price_modifier: 0 },
      { type: 'surprise', label: 'Option', value: 'Maxi',    stock: 10, price_modifier: 10 },
      { type: 'surprise', label: 'Option', value: 'Mini',    stock: 10, price_modifier: -5 },
    ],
  },
  {
    name: 'Patchwork Shopper',
    description:
      'No single scrap was big enough, so we sewed them together. Seven upholstery offcuts, one surprisingly coherent bag.',
    price: 58,
    images: [img(18)],
    is_surprise: false,
    tags: ['Tote', 'Colourful', 'Upcycled', 'Market'],
    variants: [
      { type: 'color', label: 'Palette', value: 'Warm Tones',    stock: 3, price_modifier: 0, image: img(72) },
      { type: 'color', label: 'Palette', value: 'Cool Tones',    stock: 3, price_modifier: 0, image: img(73) },
      { type: 'color', label: 'Palette', value: 'Mixed Vintage', stock: 2, price_modifier: 0, image: img(74) },
    ],
  },
  {
    name: 'Brocade Evening Bag',
    description:
      'Salvaged from 1970s dining chair cushions. Gold brocade on ivory. Small, structured, completely unforgettable.',
    price: 78,
    images: [img(21)],
    is_surprise: false,
    tags: ['Clutch', 'Bags', 'Limited', 'Evening', 'Colourful'],
    variants: [
      { type: 'color', label: 'Lining', value: 'Ivory Silk',   stock: 2, price_modifier: 0, image: img(75) },
      { type: 'color', label: 'Lining', value: 'Black Cotton', stock: 1, price_modifier: 0, image: img(76) },
    ],
  },
  {
    name: 'Linen Backpack',
    description:
      'Heavy linen from upholstery offcuts. Padded back panel, adjustable straps, zipper side pocket. Actually comfortable to wear all day.',
    price: 85,
    images: [img(23)],
    is_surprise: false,
    tags: ['Backpack', 'Bags', 'Travel'],
    variants: [
      { type: 'color', label: 'Fabric', value: 'Natural Linen',stock: 5, price_modifier: 0, image: img(77) },
      { type: 'color', label: 'Fabric', value: 'Washed Grey',  stock: 4, price_modifier: 0, image: img(78) },
      { type: 'color', label: 'Fabric', value: 'Deep Teal',    stock: 3, price_modifier: 0, image: img(79) },
      { type: 'color', label: 'Fabric', value: 'Rust Brown',   stock: 0, price_modifier: 0, image: img(80) },
    ],
  },
  {
    name: 'Mini Coin Purse',
    description:
      'Leftover velvet scraps become something useful. Zip closure, stiff lining, fits coins, a card, and a lip balm.',
    price: 18,
    images: [img(26)],
    is_surprise: false,
    tags: ['Wallet', 'Bags', 'Colourful', 'Upcycled'],
    variants: [
      { type: 'color', label: 'Colour', value: 'Marigold',  stock: 6, price_modifier: 0, image: img(81) },
      { type: 'color', label: 'Colour', value: 'Deep Red',  stock: 7, price_modifier: 0, image: img(82) },
      { type: 'color', label: 'Colour', value: 'Sage Green',stock: 5, price_modifier: 0, image: img(83) },
      { type: 'color', label: 'Colour', value: 'Lavender',  stock: 4, price_modifier: 0, image: img(84) },
      { type: 'color', label: 'Colour', value: 'Mustard',   stock: 6, price_modifier: 0, image: img(85) },
      { type: 'color', label: 'Colour', value: 'Teal',      stock: 3, price_modifier: 0, image: img(86) },
      { type: 'color', label: 'Colour', value: 'Rust',      stock: 5, price_modifier: 0, image: img(87) },
      { type: 'color', label: 'Colour', value: 'Ink Black', stock: 0, price_modifier: 0, image: img(88) },
    ],
  },
  {
    name: 'Canvas Weekend Bag',
    description:
      'Old exhibition tarpaulin becomes your perfect overnight companion. Wide zipper, two handles, removable shoulder strap.',
    price: 92,
    images: [img(28)],
    is_surprise: false,
    tags: ['Bags', 'Travel', 'Upcycled'],
    variants: [
      { type: 'color', label: 'Canvas', value: 'Raw Natural', stock: 4, price_modifier: 0, image: img(89) },
      { type: 'color', label: 'Canvas', value: 'Faded Khaki', stock: 3, price_modifier: 0, image: img(90) },
      { type: 'color', label: 'Canvas', value: 'Storm Grey',  stock: 2, price_modifier: 0, image: img(91) },
    ],
  },
  {
    name: 'Velvet Pouch',
    description:
      'Small drawstring pouch from velvet offcuts. For jewellery, seeds, spare buttons — whatever needs a soft home.',
    price: 22,
    images: [img(31)],
    is_surprise: false,
    tags: ['Bags', 'Colourful', 'Seasonal'],
    variants: [
      { type: 'color', label: 'Colour', value: 'Plum',      stock: 8, price_modifier: 0, image: img(92) },
      { type: 'color', label: 'Colour', value: 'Terracotta',stock: 7, price_modifier: 0, image: img(93) },
      { type: 'color', label: 'Colour', value: 'Sky Blue',  stock: 6, price_modifier: 0, image: img(94) },
      { type: 'color', label: 'Colour', value: 'Ivory',     stock: 9, price_modifier: 0, image: img(95) },
      { type: 'color', label: 'Colour', value: 'Olive',     stock: 5, price_modifier: 0, image: img(96) },
    ],
  },
  {
    name: 'Stripe Shoulder Bag',
    description:
      'Upholstery stripe fabric with a single adjustable strap. Two interior pockets, magnetic clasp. Clean lines, loud fabric.',
    price: 52,
    images: [img(33)],
    is_surprise: false,
    tags: ['Bags', 'Crossbody', 'Upcycled', 'Colourful'],
    variants: [
      { type: 'color', label: 'Stripe', value: 'Cream & Tan',    stock: 4, price_modifier: 0, image: img(97) },
      { type: 'color', label: 'Stripe', value: 'Rust & Navy',    stock: 3, price_modifier: 0, image: img(98) },
      { type: 'color', label: 'Stripe', value: 'Forest & Ivory', stock: 2, price_modifier: 0, image: img(99) },
      { type: 'color', label: 'Stripe', value: 'Black & Ecru',   stock: 0, price_modifier: 0, image: img(100) },
    ],
  },
  {
    name: 'Satchel Classic',
    description:
      "Structured satchel from heavy upholstery fabric. Top handle and shoulder strap, buckle closure. The shape you know, the fabric you won't find anywhere else.",
    price: 62,
    images: [img(36)],
    is_surprise: false,
    tags: ['Bags', 'Travel', 'Upcycled'],
    variants: [
      { type: 'color', label: 'Fabric', value: 'Camel Tweed', stock: 5, price_modifier: 0, image: img(101) },
      { type: 'color', label: 'Fabric', value: 'Houndstooth', stock: 4, price_modifier: 0, image: img(102) },
      { type: 'color', label: 'Fabric', value: 'Cobalt Blue',  stock: 3, price_modifier: 0, image: img(103) },
    ],
  },
  {
    name: 'The One-Off Tote',
    description:
      "One piece. No variants. A truly unique tote cut from a fragment of antique tapestry we found at an estate sale in Évora. When it's gone, it's gone.",
    price: 95,
    images: [img(39)],
    is_surprise: false,
    tags: ['Tote', 'Limited', 'Upcycled', 'Colourful'],
    variants: [],
  },
]

// ── Store locations (map pins) ─────────────────────────────────────────────

const STORES = [
  {
    name: 'Mercado de Arroios',
    address: 'Rua Arroios, Lisboa',
    lat: 38.7224,
    lng: -9.1355,
    website: null,
  },
  {
    name: 'Mercado da Ribeira',
    address: 'Av. 24 de Julho 49, Lisboa',
    lat: 38.7069,
    lng: -9.1466,
    website: null,
  },
  {
    name: 'Feira da Ladra',
    address: 'Campo de Santa Clara, Lisboa',
    lat: 38.7158,
    lng: -9.1285,
    website: null,
  },
  {
    name: 'Mercado Bom Sucesso',
    address: 'Rua do Bom Sucesso 74, Porto',
    lat: 41.1579,
    lng: -8.6311,
    website: null,
  },
  {
    name: 'Mercado Municipal de Braga',
    address: 'Largo do Barão de São Martinho, Braga',
    lat: 41.5506,
    lng: -8.4260,
    website: null,
  },
]

// ── Seed ───────────────────────────────────────────────────────────────────

async function seed() {
  console.log('🌱 Seeding Jafui Ecobags...\n')

  // 1. Upsert tags (keeps any extras already in the table)
  const { error: tagError } = await supabase
    .from('tags')
    .upsert(TAGS, { onConflict: 'slug' })

  if (tagError) {
    console.error('Failed to upsert tags:', tagError.message)
    console.error('Make sure you ran the schema SQL and your .env.local is correct.')
    process.exit(1)
  }

  const { data: allTags } = await supabase.from('tags').select('*')
  const tagMap = new Map(allTags!.map((t) => [t.name, t.id]))
  console.log(`✓ Tags ready (${tagMap.size} total)\n`)

  // 2. Clear products — cascade deletes variants and product_tags
  await supabase.from('products').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  console.log('✓ Cleared existing products')

  // 3. Clear and re-seed store locations
  await supabase.from('store_locations').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  const { error: storeError } = await supabase.from('store_locations').insert(STORES)
  if (storeError) console.warn('  ⚠ Store locations:', storeError.message)
  else console.log(`✓ ${STORES.length} store locations seeded`)

  console.log()

  // 4. Insert products
  let inserted = 0
  for (const p of PRODUCTS) {
    const { data: product, error } = await supabase
      .from('products')
      .insert({
        name: p.name,
        slug: slug(p.name),
        description: p.description,
        price: p.price,
        images: p.images,
        is_active: true,
        is_surprise: p.is_surprise,
      })
      .select('id')
      .single()

    if (error || !product) {
      console.error(`✗ Failed: "${p.name}" — ${error?.message}`)
      continue
    }

    if (p.variants.length > 0) {
      const { error: varError } = await supabase
        .from('product_variants')
        .insert(p.variants.map((v) => ({ ...v, product_id: product.id })))
      if (varError) console.warn(`  ⚠ Variants for "${p.name}": ${varError.message}`)
    }

    const tagIds = p.tags.map((name) => tagMap.get(name)).filter((id): id is string => !!id)
    if (tagIds.length > 0) {
      await supabase
        .from('product_tags')
        .insert(tagIds.map((tag_id) => ({ product_id: product.id, tag_id })))
    }

    const variantSummary = p.variants.length
      ? `${p.variants.length} variants (${[...new Set(p.variants.map((v) => v.type))].join('+')})`
      : 'no variants'
    console.log(`✓ ${p.name} — €${p.price} — ${variantSummary}${p.is_surprise ? ' 🎁' : ''}`)
    inserted++
  }

  console.log(`\n✅ Done! ${inserted}/${PRODUCTS.length} products seeded.`)
  console.log('👉 Visit http://localhost:3000 to see them\n')
}

seed().catch(console.error)
