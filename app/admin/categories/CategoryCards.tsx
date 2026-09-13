'use client'

import Link from 'next/link'
import { Plus, ImageOff } from 'lucide-react'

interface CategoryCard {
  id: string
  name: string
  cover: string | null
  count: number
  thumbs: string[]
}

/**
 * Deliberately photo-led. The person using this thinks in pictures of her
 * bags, not in rows of product names, so the picture is the control and the
 * name is the caption.
 */
export function CategoryCards({ categories }: { categories: CategoryCard[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {categories.map((c) => (
        <Link
          key={c.id}
          href={`/admin/categories/${c.id}`}
          className="group block border border-gray-300 rounded-sm bg-white overflow-hidden hover:border-[#0D0D0D] transition-colors"
        >
          <div className="relative aspect-[4/3] bg-gray-100 flex items-center justify-center">
            {c.cover ? (
              // eslint-disable-next-line @next/next/no-img-element -- Supabase storage URL, not a build-time asset
              <img src={c.cover} alt="" className="w-full h-full object-cover" />
            ) : (
              <ImageOff size={22} className="text-gray-400" aria-hidden />
            )}
          </div>

          <div className="p-3">
            <p className="text-sm font-semibold text-[#0D0D0D] leading-snug">{c.name}</p>
            <p className="text-[13px] text-gray-600 mt-0.5">
              {c.count === 0
                ? 'Ainda sem produtos'
                : c.count === 1
                ? '1 produto'
                : c.count + ' produtos'}
            </p>

            {c.thumbs.length > 0 && (
              <div className="flex gap-1 mt-2">
                {c.thumbs.map((t) => (
                  <div key={t} className="w-8 h-8 rounded-sm overflow-hidden bg-gray-100 flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element -- Supabase storage URL */}
                    <img src={t} alt="" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </Link>
      ))}

      {/* Same size and shape as a category card, so it reads as "one more of
          these" rather than as a button she has to go looking for. */}
      <Link
        href="/admin/categories/new"
        className="flex flex-col items-center justify-center gap-2 min-h-[200px] border-2 border-dashed border-gray-400 rounded-sm text-gray-600 hover:border-[#0D0D0D] hover:text-[#0D0D0D] hover:bg-gray-50 transition-colors"
      >
        <Plus size={26} aria-hidden />
        <span className="text-sm font-semibold">Nova Categoria</span>
      </Link>
    </div>
  )
}
