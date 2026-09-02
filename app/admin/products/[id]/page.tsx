import { createClient } from '@/lib/supabase/server'
import { ProductForm } from '@/components/admin/ProductForm'
import { notFound } from 'next/navigation'
import type { Product, Tag } from '@/types'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditProductPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: raw }, { data: tags }, { data: categories }, { data: parents }, { count: childCount }] =
    await Promise.all([
      supabase
        .from('products')
        .select('*, product_tags(tag_id, tags(id, name, slug, type)), product_variants(*, category:product_categories(*))')
        .eq('id', id)
        .single(),
      supabase.from('tags').select('*').order('name'),
      supabase.from('product_categories').select('*').order('sort_order'),
      // Excludes itself: a product cannot be its own categoria.
      supabase.from('products').select('id, name').is('parent_id', null).neq('id', id).order('name'),
      supabase.from('products').select('id', { count: 'exact', head: true }).eq('parent_id', id),
    ])

  if (!raw) notFound()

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
        parents={parents ?? []}
        hasChildren={(childCount ?? 0) > 0}
        mode="edit"
      />
    </div>
  )
}
