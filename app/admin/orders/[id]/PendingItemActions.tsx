'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { formatPrice } from '@/lib/format'
import { isSoldOut, sortVariants, variantAvailable, variantImages } from '@/lib/products'
import type { Product, ProductVariant } from '@/types'

/** A piece in the shop she can swap in: a variant, or a product sold on its own. */
interface Piece {
  key: string
  productId: string
  variantId: string | null
  name: string
  detail: string | null
  price: number
  image: string | null
  search: string
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** The pieces for sale now, as the checkout would sell them. */
function piecesFrom(products: Array<Product & { variants?: ProductVariant[] }>, inOrder: string[]): Piece[] {
  const out: Piece[] = []
  for (const p of products) {
    const variants = p.variants ?? []
    if (variants.length) {
      for (const v of sortVariants(variants)) {
        if (!variantAvailable(v) || inOrder.includes(v.id)) continue
        const detail = `${v.label}: ${v.value}`
        out.push({
          key: v.id,
          productId: p.id,
          variantId: v.id,
          name: p.name,
          detail,
          price: Number(p.price) + Number(v.price_modifier),
          image: variantImages(v)[0] ?? p.images?.[0] ?? null,
          search: plain(`${p.name} ${detail}`),
        })
      }
    } else if (!isSoldOut({ variants: [], stock: p.stock }) && !inOrder.includes(p.id)) {
      out.push({
        key: p.id,
        productId: p.id,
        variantId: null,
        name: p.name,
        detail: null,
        price: Number(p.price),
        image: p.images?.[0] ?? null,
        search: plain(p.name),
      })
    }
  }
  return out
}

const SHOWN = 40

/**
 * Under each piece of a pending order: take it off the order, or swap it for
 * another piece from the shop, once she has spoken to the customer (client,
 * 9 Dec 2026). The total follows and the customer is told in the approval
 * email. The piece that leaves stays sold out unless she ticks the box.
 */
export function PendingItemActions({
  orderId,
  itemId,
  name,
  only,
  inOrder,
}: {
  orderId: string
  itemId: string
  /** "Bolsa cintura pequena (Azul-marinho)". */
  name: string
  /** The order's only piece: it cannot be taken off, only swapped. */
  only: boolean
  /** The pieces already in the order (variant id, or product id), left out of the choices. */
  inOrder: string[]
}) {
  const router = useRouter()
  const [mode, setMode] = useState<'remove' | 'replace' | null>(null)
  const [restock, setRestock] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pieces, setPieces] = useState<Piece[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<Piece | null>(null)

  const matches = useMemo(() => {
    if (!pieces) return []
    const words = plain(query).split(/\s+/).filter(Boolean)
    return pieces.filter((p) => words.every((w) => p.search.includes(w)))
  }, [pieces, query])

  function open(next: 'remove' | 'replace') {
    setMode(next)
    setRestock(false)
    setChosen(null)
    setQuery('')
    if (next === 'replace' && !pieces) load()
  }

  async function load() {
    setLoadError(false)
    const { data, error } = await createClient()
      .from('products')
      .select('*, variants:product_variants(*)')
      .eq('is_active', true)
      .order('name')
    if (error || !data) {
      setLoadError(true)
      return
    }
    setPieces(piecesFrom(data as Array<Product & { variants?: ProductVariant[] }>, inOrder))
  }

  async function send(body: Record<string, unknown>, done: string) {
    setBusy(true)
    try {
      const res = await fetch(`/api/orders/${orderId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, restock, ...body }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(json.error ?? 'Algo correu mal. Tenta outra vez.')
        return
      }
      toast.success(done, {
        description: [
          typeof json.total === 'number' ? `Novo total: ${formatPrice(json.total)}.` : null,
          restock ? `${json.restocked ?? 0} peça de volta à venda.` : null,
        ]
          .filter(Boolean)
          .join(' '),
      })
      setMode(null)
      router.refresh()
    } catch {
      toast.error('Erro de ligação. Tenta outra vez.')
    } finally {
      setBusy(false)
    }
  }

  const link = 'text-[12px] text-gray-600 underline underline-offset-2 hover:text-[#0D0D0D] transition-colors disabled:opacity-40'
  const panel = 'mt-3 p-4 bg-gray-50 border border-gray-200 rounded-sm space-y-3'
  const restockBox = (
    <label className="flex items-start gap-2 text-sm text-[#0D0D0D] cursor-pointer">
      <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="accent-[#0D0D0D] mt-0.5" />
      <span>
        Voltar a pôr <b className="font-medium">{name}</b> à venda
        <span className="block text-xs text-gray-500">
          Marca só se a peça está boa e foi o cliente que já não a quis. Por marcar, continua esgotada.
        </span>
      </span>
    </label>
  )

  return (
    <div className="pl-16">
      {mode === null && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
          {!only && (
            <button type="button" onClick={() => open('remove')} className={link}>
              Tirar do pedido
            </button>
          )}
          <button type="button" onClick={() => open('replace')} className={link}>
            Trocar por outra peça
          </button>
        </div>
      )}

      {mode === 'remove' && (
        <div className={panel}>
          <p className="text-[13px] text-[#0D0D0D] leading-relaxed">
            Tirar <b className="font-medium">{name}</b> do pedido? O total é recalculado (com o cupão, se houver) e o
            cliente vê a alteração no email de aprovação.
          </p>
          {restockBox}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => send({ action: 'remove' }, 'Peça tirada do pedido')}
              className="text-xs tracking-widest uppercase bg-[#0D0D0D] text-white px-4 py-2.5 rounded-sm hover:bg-[#5C4030] transition-colors disabled:opacity-40"
            >
              {busy ? 'A tirar...' : 'Tirar do pedido'}
            </button>
            <button type="button" disabled={busy} onClick={() => setMode(null)} className={link}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {mode === 'replace' && (
        <div className={panel}>
          <p className="text-[13px] text-[#0D0D0D]">
            Trocar <b className="font-medium">{name}</b> por:
          </p>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Procurar pelo nome ou pela cor..."
            autoFocus
            className="w-full h-9 border border-gray-300 bg-white rounded-sm px-3 text-sm text-[#0D0D0D] focus:outline-none focus:border-[#0D0D0D]"
          />
          {loadError ? (
            <p className="text-sm text-red-600">
              Não foi possível carregar as peças.{' '}
              <button type="button" onClick={load} className="underline">
                Tentar outra vez
              </button>
            </p>
          ) : !pieces ? (
            <p className="text-sm text-gray-600">A carregar as peças à venda...</p>
          ) : matches.length === 0 ? (
            <p className="text-sm text-gray-600">Nenhuma peça à venda com esse nome.</p>
          ) : (
            <div role="radiogroup" aria-label="Peça nova" className="max-h-72 overflow-y-auto border border-gray-200 bg-white rounded-sm divide-y divide-gray-100">
              {matches.slice(0, SHOWN).map((p) => {
                const active = chosen?.key === p.key
                return (
                  <button
                    key={p.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setChosen(p)}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${active ? 'bg-[#0D0D0D] text-white' : 'hover:bg-gray-50'}`}
                  >
                    <span className="relative w-9 h-11 flex-shrink-0 bg-gray-100 overflow-hidden rounded-sm">
                      {p.image && <Image src={p.image} alt="" fill sizes="36px" className="object-cover" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm truncate">{p.name}</span>
                      {p.detail && (
                        <span className={`block text-xs truncate ${active ? 'text-gray-300' : 'text-gray-600'}`}>{p.detail}</span>
                      )}
                    </span>
                    <span className="text-sm tabular-nums flex-shrink-0">{formatPrice(p.price)}</span>
                  </button>
                )
              })}
            </div>
          )}
          {pieces && matches.length > SHOWN && (
            <p className="text-xs text-gray-500">
              A mostrar {SHOWN} de {matches.length}. Escreve o nome para encontrar a que queres.
            </p>
          )}
          {restockBox}
          <div className="flex flex-wrap gap-3 items-center">
            <button
              type="button"
              disabled={busy || !chosen}
              onClick={() => chosen && send({ action: 'replace', productId: chosen.productId, variantId: chosen.variantId }, 'Peça trocada')}
              className="text-xs tracking-widest uppercase bg-[#0D0D0D] text-white px-4 py-2.5 rounded-sm hover:bg-[#5C4030] transition-colors disabled:opacity-40"
            >
              {busy ? 'A trocar...' : 'Trocar'}
            </button>
            <button type="button" disabled={busy} onClick={() => setMode(null)} className={link}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
