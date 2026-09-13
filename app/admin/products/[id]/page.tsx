import { createClient } from '@/lib/supabase/server'
import { ProductForm } from '@/components/admin/ProductForm'
import { notFound } from 'next/navigation'
import type { Product, Tag } from '@/types'

interface PageProps {
  params: Promise<{ id: string }>
}

interface Row {
  id: string
  name: string
  parent_id: string | null
}

export default async function EditProductPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: raw }, { data: tags }, { data: categories }, { data: rows }] =
    await Promise.all([
      supabase
        .from('products')
        .select('*, product_tags(tag_id, tags(id, name, slug, type)), product_variants(*, category:product_categories(*))')
        .eq('id', id)
        .single(),
      supabase.from('tags').select('*').order('name'),
      supabase.from('product_categories').select('*').order('sort_order'),
      // One pass over every product. Both directions of the hierarchy are
      // derived from it below, which is cheaper and more consistent than
      // asking the database the same question twice.
      supabase.from('products').select('id, name, parent_id').order('name'),
    ])

  if (!raw) notFound()

  const all = (rows ?? []) as Row[]
  const holdsChildren = new Set(
    all.filter((p) => p.parent_id).map((p) => p.parent_id as string)
  )

  // Categorias this product could be filed under.
  const parents = all.filter((p) => p.parent_id === null && p.id !== id)

  // Products already inside this one.
  const children = all.filter((p) => p.parent_id === id)

  // What she may add to this categoria: not itself, not already inside a
  // different categoria (so she cannot silently steal one), and not a
  // categoria itself, since nesting is capped at one level.
  const candidates = all.filter(
    (p) =>
      p.id !== id &&
      (p.parent_id === null || p.parent_id === id) &&
      !holdsChildren.has(p.id)
  )

  const product: Product = {
    ...raw,
    tags: (raw.product_tags as Array<{ tags: Tag }> | null)?.map((pt) => pt.tags).filter(Boolean) ?? [],
    variants: raw.product_variants ?? [],
  }

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-8">
        Editar: {product.name}
      </h1>
      <ProductForm
        product={product}
        tags={tags ?? []}
        categories={categories ?? []}
        parents={parents}
        candidates={candidates}
        initialChildIds={children.map((c) => c.id)}
        mode="edit"
      />
    </div>
  )
}
