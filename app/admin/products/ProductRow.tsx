'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Star } from 'lucide-react'
import { DeleteProductButton } from './DeleteProductButton'
import { formatPrice } from '@/lib/format'

interface Props {
  product: {
    id: string
    name: string
    price: number
    is_active: boolean
    is_featured?: boolean
    /** Nothing left to buy: the shop shows it greyed out with "Já fui, ups!". */
    sold_out?: boolean
  }
}

export function ProductRow({ product: p }: Props) {
  const router = useRouter()
  const [toggling, setToggling] = useState(false)

  async function toggleActive(e: React.MouseEvent) {
    e.stopPropagation()
    setToggling(true)
    const supabase = createClient()
    await supabase.from('products').update({ is_active: !p.is_active }).eq('id', p.id)
    router.refresh()
    setToggling(false)
  }

  return (
    <tr
      onClick={() => router.push(`/admin/products/${p.id}`)}
      className="cursor-pointer hover:bg-gray-50/60 transition-colors"
    >
      <td className="px-4 py-3.5 text-[#0D0D0D] font-medium text-sm">
        <span className="flex items-center gap-2">
          <span>{p.name}</span>
          {p.is_featured && (
            <span
              title="Aparece na página inicial"
              className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-amber-800 bg-amber-50 border border-amber-300 rounded-sm px-1.5 py-0.5"
            >
              <Star size={10} className="fill-amber-800 stroke-amber-800" aria-hidden />
              Destaque
            </span>
          )}
          {p.sold_out && (
            <span
              title="Sem stock: a loja mostra-o a cinzento. Aumenta o stock para o voltar a pôr à venda."
              className="text-[11px] font-semibold uppercase tracking-wide text-red-700 bg-red-50 border border-red-200 rounded-sm px-1.5 py-0.5"
            >
              Esgotado
            </span>
          )}
        </span>
      </td>
      <td className="px-4 py-3.5 text-gray-500 text-sm">{formatPrice(p.price)}</td>
      <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={toggleActive}
          disabled={toggling}
          className={`text-[11px] font-semibold tracking-wide uppercase px-2.5 py-1 rounded-sm transition-colors disabled:opacity-50 ${
            p.is_active
              ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
              : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200'
          }`}
        >
          {toggling ? '...' : p.is_active ? 'Ativo' : 'Inativo'}
        </button>
      </td>
      <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-end gap-4">
          <Link
            href={`/admin/products/${p.id}`}
            className="text-[11px] font-bold uppercase tracking-wide text-gray-600 hover:text-[#0D0D0D] transition-colors"
          >
            Editar
          </Link>
          <DeleteProductButton id={p.id} name={p.name} />
        </div>
      </td>
    </tr>
  )
}
