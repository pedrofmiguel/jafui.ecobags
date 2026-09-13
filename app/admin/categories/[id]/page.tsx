import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { CategoryPicker } from './CategoryPicker'

interface PageProps {
  params: Promise<{ id: string }>
}

interface Row {
  id: string
  name: string
  images: string[] | null
  parent_id: string | null
  is_category: boolean | null
}

export default async function CategoryDetailPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  // One pass over every product; both the categoria itself and the two
  // derived lists come out of it.
  const { data: rows } = await supabase
    .from('products')
    .select('id, name, images, parent_id, is_category')
    .order('name')

  const all = (rows ?? []) as Row[]
  const category = all.find((p) => p.id === id)
  if (!category) notFound()

  const holdsChildren = new Set(
    all.filter((p) => p.parent_id).map((p) => p.parent_id as string)
  )

  // Everything she may put in here: not the categoria itself, not already
  // inside a different one, and not a categoria in its own right, since
  // nesting is capped at one level.
  const products = all
    .filter(
      (p) =>
        p.id !== id &&
        (p.parent_id === null || p.parent_id === id) &&
        !p.is_category &&
        !holdsChildren.has(p.id)
    )
    .map((p) => ({
      id: p.id,
      name: p.name,
      image: p.images?.[0] ?? null,
      inside: p.parent_id === id,
    }))

  return (
    <div>
      <Link
        href="/admin/categories"
        className="inline-flex items-center gap-1 text-[13px] text-gray-600 hover:text-[#0D0D0D] transition-colors mb-6"
      >
        <ChevronLeft size={14} aria-hidden />
        Categorias
      </Link>

      <div className="flex items-start gap-4 mb-8">
        <div className="w-20 h-16 rounded-sm overflow-hidden bg-gray-100 flex-shrink-0">
          {category.images?.[0] && (
            // eslint-disable-next-line @next/next/no-img-element -- Supabase storage URL
            <img src={category.images[0]} alt="" className="w-full h-full object-cover" />
          )}
        </div>
        <div>
          <h1 className="text-xl font-semibold text-[#0D0D0D]">{category.name}</h1>
          <Link
            href={`/admin/products/${category.id}`}
            className="text-[13px] text-gray-600 underline hover:text-[#0D0D0D] transition-colors"
          >
            Editar nome, fotografias e preço
          </Link>
        </div>
      </div>

      <CategoryPicker categoryId={category.id} products={products} />
    </div>
  )
}
