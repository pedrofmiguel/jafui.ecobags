import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { NewCollectionForm } from './NewCollectionForm'

export default function NewCollectionPage() {
  return (
    <div>
      <Link
        href="/admin/collections"
        className="inline-flex items-center gap-1 text-[13px] text-gray-600 hover:text-[#0D0D0D] transition-colors mb-6"
      >
        <ChevronLeft size={14} aria-hidden />
        Coleções
      </Link>

      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-2">Nova Coleção</h1>
      <p className="text-[13px] text-gray-600 leading-relaxed mb-8 max-w-xl">
        Só precisa de um nome e de uma fotografia. A seguir escolhe os produtos
        que pertencem a esta coleção.
      </p>

      <NewCollectionForm />
    </div>
  )
}
