import { createClient } from '@/lib/supabase/server'
import { ProductForm } from '@/components/admin/ProductForm'

export default async function NewProductPage() {
  const supabase = await createClient()
  const [{ data: tags }, { data: categories }, { data: parents }] = await Promise.all([
    supabase.from('tags').select('*').order('name'),
    supabase.from('product_categories').select('*').order('sort_order'),
    // Only top-level products can be a categoria — nesting is one level deep.
    supabase.from('products').select('id, name').is('parent_id', null).order('name'),
  ])

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-8">Novo Produto</h1>
      <ProductForm
        tags={tags ?? []}
        categories={categories ?? []}
        parents={parents ?? []}
        // Nothing can be filed inside a product that does not exist yet.
        candidates={[]}
        initialChildIds={[]}
        mode="create"
      />
    </div>
  )
}
