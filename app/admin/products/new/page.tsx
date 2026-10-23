import { createClient } from '@/lib/supabase/server'
import { ProductForm } from '@/components/admin/ProductForm'

export default async function NewProductPage() {
  const supabase = await createClient()
  const [{ data: tags }, { data: categories }, { data: collections }] = await Promise.all([
    supabase.from('tags').select('*').order('name'),
    supabase.from('product_categories').select('*').order('sort_order'),
    supabase.from('collections').select('id, name').order('name'),
  ])

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-8">Novo Produto</h1>
      <ProductForm
        tags={tags ?? []}
        categories={categories ?? []}
        collections={collections ?? []}
        mode="create"
      />
    </div>
  )
}
