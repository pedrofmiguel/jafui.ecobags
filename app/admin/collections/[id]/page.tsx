import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { CollectionPicker } from './CollectionPicker'
import { EditCollectionForm } from './EditCollectionForm'
import { LastEdit } from '../../LastEdit'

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
    supabase.from('collections').select('*').eq('id', id).single(),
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

      <div className="mb-8 space-y-1">
        <h1 className="text-xl font-semibold text-[#0D0D0D]">{collection.name}</h1>
        <LastEdit by={collection.edited_by} at={collection.edited_at} />
      </div>

      <EditCollectionForm collection={collection} />

      <CollectionPicker collectionId={collection.id} products={products} />
    </div>
  )
}
