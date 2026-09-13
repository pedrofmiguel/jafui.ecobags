import { createClient } from '@/lib/supabase/server'
import { CategoryCards } from './CategoryCards'

interface Row {
  id: string
  name: string
  images: string[] | null
  parent_id: string | null
  is_category: boolean | null
}

export default async function AdminCategoriesPage() {
  const supabase = await createClient()
  const { data: rows } = await supabase
    .from('products')
    .select('id, name, images, parent_id, is_category')
    .order('name')

  const all = (rows ?? []) as Row[]

  const childrenOf = new Map<string, Row[]>()
  for (const p of all) {
    if (!p.parent_id) continue
    const list = childrenOf.get(p.parent_id) ?? []
    list.push(p)
    childrenOf.set(p.parent_id, list)
  }

  // The flag OR children, so categorias created before the flag still show.
  const categories = all
    .filter((p) => !p.parent_id && (p.is_category || childrenOf.has(p.id)))
    .map((p) => {
      const kids = childrenOf.get(p.id) ?? []
      return {
        id: p.id,
        name: p.name,
        cover: p.images?.[0] ?? null,
        count: kids.length,
        thumbs: kids.map((k) => k.images?.[0] ?? null).filter(Boolean).slice(0, 4) as string[],
      }
    })

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-2">Categorias</h1>
      <p className="text-[13px] text-gray-600 leading-relaxed mb-8 max-w-xl">
        Uma categoria junta vários produtos. Na loja aparece a categoria, e os
        produtos dela quando o cliente a abre.
      </p>
      <CategoryCards categories={categories} />
    </div>
  )
}
