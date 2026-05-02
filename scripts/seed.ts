import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'
import * as fs from 'fs'

// Load .env.local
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

// ── Helpers ────────────────────────────────────────────────────────────────

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

// Picsum photos — deterministic seeds so images are consistent across runs
function img(seed: number, w = 800, h = 1000) {
  return `https://picsum.photos/seed/jafui${seed}/${w}/${h}`
}

// ── Data ───────────────────────────────────────────────────────────────────

const PRODUCTS = [
  {
    name: 'The Sofa Tote',
    description:
      'Cut from the arm of a mid-century velvet sofa. Deep olive green with a subtle texture that only years of use can produce. Fully lined with cotton.',
    price: 48,
    images: [img(1), img(2), img(3)],
    is_surprise: false,
    tags: ['Tote', 'Upcycled'],
    variants: [
      { type: 'size', label: 'Size', value: 'Small', stock: 3, price_modifier: 0 },
      { type: 'size', label: 'Size', value: 'Large', stock: 2, price_modifier: 8 },
    ],
  },
  {
    name: 'Curtain Crossbody',
    description:
      'Made from a thick linen curtain with a faded floral print. Adjustable strap, zip closure, one interior pocket.',
    price: 36,
    images: [img(4), img(5)],
    is_surprise: false,
    tags: ['Bags', 'Colourful'],
    variants: [
      { type: 'color', label: 'Fabric', value: 'Faded Floral', stock: 4, price_modifier: 0 },
      { type: 'color', label: 'Fabric', value: 'Dusty Stripe', stock: 2, price_modifier: 0 },
    ],
  },
  {
    name: 'Tapestry Bucket Bag',
    description:
      'Woven tapestry rescued from an estate sale in Braga. Every thread tells a story. Leather handles, drawstring top.',
    price: 65,
    images: [img(6), img(7), img(8)],
    is_surprise: false,
    tags: ['Bags', 'Limited', 'Upcycled'],
    variants: [
      { type: 'color', label: 'Tapestry', value: 'Earth Tones', stock: 1, price_modifier: 0 },
      { type: 'color', label: 'Tapestry', value: 'Blue & Gold', stock: 1, price_modifier: 0 },
    ],
  },
  {
    name: 'Velvet Clutch',
    description:
      'A small evening clutch from deep burgundy sofa velvet. Magnetic snap closure. Fits your essentials and nothing more.',
    price: 28,
    images: [img(9), img(10)],
    is_surprise: false,
    tags: ['Bags', 'Limited'],
    variants: [
      { type: 'color', label: 'Colour', value: 'Burgundy', stock: 5, price_modifier: 0 },
      { type: 'color', label: 'Colour', value: 'Forest Green', stock: 3, price_modifier: 0 },
      { type: 'color', label: 'Colour', value: 'Midnight Blue', stock: 2, price_modifier: 0 },
    ],
  },
  {
    name: 'Wide Market Tote',
    description:
      'Heavy-duty canvas from old awning fabric. Big enough for a full market haul. Reinforced seams, no apologies.',
    price: 42,
    images: [img(11), img(12)],
    is_surprise: false,
    tags: ['Tote', 'Upcycled'],
    variants: [
      { type: 'color', label: 'Colour', value: 'Natural', stock: 6, price_modifier: 0 },
      { type: 'color', label: 'Colour', value: 'Ochre Stripe', stock: 4, price_modifier: 0 },
    ],
  },
  {
    name: 'The Surprise Bag',
    description:
      'You pick the size, we pick the fabric. Every bag is a one-of-a-kind piece from whatever beautiful material we\'re currently working with. No returns — that\'s the deal.',
    price: 35,
    images: [img(13), img(14), img(15)],
    is_surprise: true,
    tags: ['Bags', 'Upcycled', 'Limited'],
    variants: [
      { type: 'size', label: 'Size', value: 'Small', stock: 8, price_modifier: 0 },
      { type: 'size', label: 'Size', value: 'Medium', stock: 8, price_modifier: 10 },
      { type: 'size', label: 'Size', value: 'Large', stock: 8, price_modifier: 18 },
    ],
  },
  {
    name: 'Patchwork Shopper',
    description:
      'No single fabric was big enough, so we sewed them all together. Seven different upholstery scraps, one very happy bag.',
    price: 55,
    images: [img(16), img(17)],
    is_surprise: false,
    tags: ['Tote', 'Colourful', 'Upcycled'],
    variants: [
      { type: 'size', label: 'Size', value: 'One Size', stock: 3, price_modifier: 0 },
    ],
  },
  {
    name: 'Brocade Evening Bag',
    description:
      'Salvaged from a set of 1970s dining chair cushions. Gold brocade on ivory. Small, structured, and completely unforgettable.',
    price: 72,
    images: [img(18), img(19)],
    is_surprise: false,
    tags: ['Bags', 'Limited', 'Colourful'],
    variants: [
      { type: 'color', label: 'Lining', value: 'Ivory Silk', stock: 2, price_modifier: 0 },
      { type: 'color', label: 'Lining', value: 'Black Cotton', stock: 1, price_modifier: 0 },
    ],
  },
]

// ── Seed ───────────────────────────────────────────────────────────────────

async function seed() {
  console.log('🌱 Seeding Jafui Ecobags...\n')

  // Fetch existing tags
  const { data: existingTags, error: tagError } = await supabase
    .from('tags')
    .select('*')

  if (tagError) {
    console.error('Failed to fetch tags:', tagError.message)
    console.error('Make sure you ran the schema SQL and your .env.local is correct.')
    process.exit(1)
  }

  const tagMap = new Map(existingTags!.map((t) => [t.name, t.id]))
  console.log(`✓ Found ${tagMap.size} existing tags`)

  // Clear existing products (clean slate)
  await supabase.from('product_tags').delete().neq('product_id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('product_variants').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('products').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  console.log('✓ Cleared existing products\n')

  for (const p of PRODUCTS) {
    // Insert product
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
      console.error(`✗ Failed to insert "${p.name}":`, error?.message)
      continue
    }

    // Insert variants
    if (p.variants.length > 0) {
      await supabase.from('product_variants').insert(
        p.variants.map((v) => ({ ...v, product_id: product.id }))
      )
    }

    // Link tags
    const tagIds = p.tags
      .map((name) => tagMap.get(name))
      .filter((id): id is string => !!id)

    if (tagIds.length > 0) {
      await supabase.from('product_tags').insert(
        tagIds.map((tag_id) => ({ product_id: product.id, tag_id }))
      )
    }

    console.log(`✓ ${p.name} — €${p.price}${p.is_surprise ? ' 🎁' : ''}`)
  }

  console.log(`\n✅ Done! ${PRODUCTS.length} products seeded.`)
  console.log('👉 Open http://localhost:3000 to see them\n')
}

seed().catch(console.error)
