'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Check, ImageOff } from 'lucide-react'

interface PickerProduct {
  id: string
  name: string
  image: string | null
  inside: boolean
}

interface Props {
  collectionId: string
  products: PickerProduct[]
}

/**
 * Tap a photo to put it in the coleção, tap again to take it out.
 *
 * There is deliberately no save button. For someone who is not confident with
 * computers, "I tapped it and it changed" is far easier to trust than "I
 * tapped it and now I must remember to save"; a forgotten save is silent data
 * loss, whereas a failed write here reverts the tile in front of her.
 */
export function CollectionPicker({ collectionId, products }: Props) {
  const router = useRouter()
  const [inside, setInside] = useState<Set<string>>(
    () => new Set(products.filter((p) => p.inside).map((p) => p.id))
  )
  const [pending, setPending] = useState<Set<string>>(new Set())

  async function toggle(id: string) {
    if (pending.has(id)) return
    const wasInside = inside.has(id)

    // Optimistic: the checkmark lands on the tap, not after the round trip.
    setInside((prev) => {
      const next = new Set(prev)
      if (wasInside) next.delete(id)
      else next.add(id)
      return next
    })
    setPending((prev) => new Set(prev).add(id))

    const supabase = createClient()
    const { error } = await supabase
      .from('products')
      .update({ collection_id: wasInside ? null : collectionId })
      .eq('id', id)

    setPending((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })

    if (error) {
      // Put it back exactly as it was, so the screen never lies about what
      // is actually saved.
      setInside((prev) => {
        const next = new Set(prev)
        if (wasInside) next.add(id)
        else next.delete(id)
        return next
      })
      toast.error('Não foi possível guardar. Tenta outra vez.')
      return
    }

    router.refresh()
  }

  if (products.length === 0) {
    return (
      <div className="border-2 border-dashed border-gray-400 rounded-sm p-10 text-center">
        <p className="text-sm font-semibold text-[#0D0D0D] mb-1">
          Ainda não há produtos para colocar aqui
        </p>
        <p className="text-[13px] text-gray-600 mb-5 max-w-sm mx-auto leading-relaxed">
          Crie primeiro os produtos em <strong>Produtos</strong>, e depois volte
          a esta página para os juntar nesta coleção.
        </p>
        <Link
          href="/admin/products/new"
          className="inline-block bg-[#0D0D0D] text-white text-sm px-6 py-2.5 rounded-sm hover:bg-gray-800 transition-colors"
        >
          Criar um produto
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <p className="text-base font-semibold text-[#0D0D0D]">
          Toque nos produtos desta coleção
        </p>
        <p className="text-[13px] text-gray-600 whitespace-nowrap">
          {inside.size === 0
            ? 'Nenhum escolhido'
            : inside.size === 1
            ? '1 escolhido'
            : inside.size + ' escolhidos'}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {products.map((p) => {
          const on = inside.has(p.id)
          const busy = pending.has(p.id)
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => toggle(p.id)}
              aria-pressed={on}
              className={`relative text-left rounded-sm overflow-hidden border-2 transition-colors ${
                on
                  ? 'border-[#0D0D0D] bg-[#0D0D0D]'
                  : 'border-gray-300 bg-white hover:border-gray-500'
              } ${busy ? 'opacity-60' : ''}`}
            >
              <div className="relative aspect-square bg-gray-100 flex items-center justify-center">
                {p.image ? (
                  // Resized: this grid shows every product at once, and the
                  // originals are phone photos of several MB each.
                  <Image src={p.image} alt="" fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover" />
                ) : (
                  <ImageOff size={22} className="text-gray-400" aria-hidden />
                )}

                {on && (
                  <>
                    <div className="absolute inset-0 bg-[#0D0D0D]/35" />
                    <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#0D0D0D] text-white flex items-center justify-center shadow">
                      <Check size={16} strokeWidth={3} />
                    </span>
                  </>
                )}
              </div>

              <p
                className={`px-2.5 py-2 text-[13px] font-semibold leading-snug ${
                  on ? 'text-white' : 'text-[#0D0D0D]'
                }`}
              >
                {p.name}
              </p>
            </button>
          )
        })}
      </div>

      <p className="text-[13px] text-gray-600 mt-5 leading-relaxed max-w-xl">
        As alterações são guardadas automaticamente. Na loja, esta coleção
        aparece como um só cartão, e estes produtos aparecem quando o cliente a
        abre.
      </p>
    </div>
  )
}
