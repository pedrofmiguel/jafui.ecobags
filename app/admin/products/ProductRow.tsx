'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { DeleteProductButton } from './DeleteProductButton'

interface Props {
  product: {
    id: string
    name: string
    price: number
    is_active: boolean
  }
  striped: boolean
}

export function ProductRow({ product: p, striped }: Props) {
  const router = useRouter()

  return (
    <tr
      onClick={() => router.push(`/admin/products/${p.id}`)}
      className={`border-b border-[#A89880]/20 cursor-pointer hover:bg-[#C4B49C]/50 transition-colors ${striped ? 'bg-[#C4B49C]/30' : ''}`}
    >
      <td className="px-4 py-3 text-ink font-medium">{p.name}</td>
      <td className="px-4 py-3 text-[#8C7D67]">€{Number(p.price).toFixed(2)}</td>
      <td className="px-4 py-3">
        <span className={`text-[9px] tracking-widest uppercase px-2 py-0.5 ${p.is_active ? 'bg-ink text-[#F7F3EE]' : 'bg-[#A89880]/40 text-[#8C7D67]'}`}>
          {p.is_active ? 'Ativo' : 'Rascunho'}
        </span>
      </td>
      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-end gap-3">
          <Link
            href={`/admin/products/${p.id}`}
            className="text-[10px] tracking-widest uppercase text-ink hover:text-[#8C7D67] transition-colors"
          >
            Editar
          </Link>
          <DeleteProductButton id={p.id} name={p.name} />
        </div>
      </td>
    </tr>
  )
}
