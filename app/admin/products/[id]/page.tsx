import { createClient } from '@/lib/supabase/server'
import { ProductForm } from '@/components/admin/ProductForm'
import { notFound } from 'next/navigation'
import type { Product } from '@/types'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditProductPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: raw }, { data: tags }, { data: categories }] = await Promise.all([
    supabase
      .from('products')
      .select('*, product_tags(tag_id, tags(id, name, slug)), product_variants(*)')
      .eq('id', id)
      .single(),
    supabase.from('tags').select('*').order('name'),
    supabase.from('product_categories').select('*').order('sort_order'),
  ])

  if (!raw) notFound()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const product: Product = {
    ...raw,
    tags: raw.product_tags?.map((pt: any) => pt.tags).filter(Boolean) ?? [],
    variants: raw.product_variants ?? [],
  }

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-8">
        Editar: {product.name}
      </h1>
      <ProductForm product={product} tags={tags ?? []} categories={categories ?? []} mode="edit" />
    </div>
  )
}
