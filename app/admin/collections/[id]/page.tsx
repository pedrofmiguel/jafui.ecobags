import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { CollectionPicker } from './CollectionPicker'

interface PageProps {
  params: Promise<{ id: string }>
}

interface ProductRow {
  id: string
  name: string
  images: string[] | null
  collection_id: string | null
}

export default async function CollectionDetailPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: collection }, { data: rows }] = await Promise.all([
    supabase.from('collections').select('id, name, image').eq('id', id).single(),
    supabase.from('products').select('id, name, images, collection_id').order('name'),
  ])

  if (!collection) notFound()

  // Everything she may put in here: not already inside a different coleção,
  // so she cannot silently take one out of another.
  const products = ((rows ?? []) as ProductRow[])
    .filter((p) => p.collection_id === null || p.collection_id === id)
    .map((p) => ({
      id: p.id,
      name: p.name,
      image: p.images?.[0] ?? null,
      inside: p.collection_id === id,
    }))

  return (
    <div>
      <Link
        href="/admin/collections"
        className="inline-flex items-center gap-1 text-[13px] text-gray-600 hover:text-[#0D0D0D] transition-colors mb-6"
      >
        <ChevronLeft size={14} aria-hidden />
        Coleções
      </Link>

      <div className="flex items-start gap-4 mb-8">
        <div className="w-20 h-16 rounded-sm overflow-hidden bg-gray-100 flex-shrink-0">
          {collection.image && (
            // eslint-disable-next-line @next/next/no-img-element -- Supabase storage URL
            <img src={collection.image} alt="" className="w-full h-full object-cover" />
          )}
        </div>
        <h1 className="text-xl font-semibold text-[#0D0D0D]">{collection.name}</h1>
      </div>

      <CollectionPicker collectionId={collection.id} products={products} />
    </div>
  )
}
