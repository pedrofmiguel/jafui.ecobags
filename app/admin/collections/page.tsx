import { createClient } from '@/lib/supabase/server'
import { CollectionCards } from './CollectionCards'

interface CollectionRow {
  id: string
  name: string
  image: string | null
  sort_order: number
}

interface ProductRow {
  id: string
  images: string[] | null
  collection_id: string | null
}

export default async function AdminCollectionsPage() {
  const supabase = await createClient()

  const [{ data: cols }, { data: prods }] = await Promise.all([
    supabase.from('collections').select('id, name, image, sort_order').order('sort_order').order('name'),
    supabase.from('products').select('id, images, collection_id'),
  ])

  const products = (prods ?? []) as ProductRow[]

  const inCollection = new Map<string, ProductRow[]>()
  for (const p of products) {
    if (!p.collection_id) continue
    const list = inCollection.get(p.collection_id) ?? []
    list.push(p)
    inCollection.set(p.collection_id, list)
  }

  const collections = ((cols ?? []) as CollectionRow[]).map((c) => {
    const mine = inCollection.get(c.id) ?? []
    return {
      id: c.id,
      name: c.name,
      cover: c.image,
      count: mine.length,
      thumbs: mine.map((p) => p.images?.[0] ?? null).filter(Boolean).slice(0, 4) as string[],
    }
  })

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-2">Coleções</h1>
      <p className="text-[13px] text-gray-600 leading-relaxed mb-8 max-w-xl">
        Uma coleção é uma casa para vários produtos. Na loja aparece a coleção,
        e os produtos dela quando o cliente a abre.
      </p>
      <CollectionCards collections={collections} />
    </div>
  )
}
