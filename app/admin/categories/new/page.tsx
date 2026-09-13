import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { NewCategoryForm } from './NewCategoryForm'

export default function NewCategoryPage() {
  return (
    <div>
      <Link
        href="/admin/categories"
        className="inline-flex items-center gap-1 text-[13px] text-gray-600 hover:text-[#0D0D0D] transition-colors mb-6"
      >
        <ChevronLeft size={14} aria-hidden />
        Categorias
      </Link>

      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-2">Nova Categoria</h1>
      <p className="text-[13px] text-gray-600 leading-relaxed mb-8 max-w-xl">
        Só precisa de um nome e de uma fotografia. A seguir escolhe os produtos
        que pertencem a esta categoria.
      </p>

      <NewCategoryForm />
    </div>
  )
}
