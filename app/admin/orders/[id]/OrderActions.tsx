'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import type { OrderStatus } from '@/types'

export function OrderActions({
  orderId,
  status,
  shippingMethod,
  suggestedFee,
  weightLabel,
}: {
  orderId: string
  status: OrderStatus
  shippingMethod?: string | null
  suggestedFee?: number | null
  weightLabel?: string
}) {
  const router = useRouter()
  const [loading, setLoading] = useState<'approve' | 'decline' | 'ship' | null>(null)
  const [shippingFee, setShippingFee] = useState(
    suggestedFee != null ? suggestedFee.toFixed(2) : ''
  )

  const isMail = shippingMethod === 'mail'

  async function handleShip() {
    const what = isMail ? 'enviada' : 'entregue'
    if (!confirm(`Marcar esta encomenda como ${what}? O cliente receberá um email de confirmação.`)) return

    setLoading('ship')
    const res = await fetch(`/api/orders/${orderId}/ship`, { method: 'POST' })
    const json = await res.json()
    setLoading(null)
    if (!res.ok) {
      toast.error(json.error ?? 'Erro ao marcar como enviada')
      return
    }
    toast.success(
      isMail ? 'Encomenda marcada como enviada' : 'Encomenda marcada como entregue',
      { description: 'O cliente foi notificado por email.' }
    )
    router.refresh()
  }

  async function handleApprove() {
    const fee = isMail ? parseFloat(shippingFee) : 0
    if (isMail && (isNaN(fee) || fee < 0)) {
      toast.error('Introduz um valor de envio válido.')
      return
    }

    setLoading('approve')
    const res = await fetch(`/api/orders/${orderId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shippingFee: fee }),
    })
    const json = await res.json()
    setLoading(null)
    if (!res.ok) {
      toast.error(json.error ?? 'Erro ao aprovar')
      return
    }
    toast.success('Encomenda aprovada — email de pagamento enviado ao cliente')
    router.refresh()
  }

  async function handleDecline() {
    if (
      !confirm(
        'Recusar esta encomenda? O cliente será notificado.\n\nAs peças continuam esgotadas na loja. Para voltar a pôr uma à venda, aumenta o stock dela em Produtos.'
      )
    )
      return
    setLoading('decline')
    const res = await fetch(`/api/orders/${orderId}/decline`, { method: 'POST' })
    const json = await res.json()
    setLoading(null)
    if (!res.ok) {
      toast.error(json.error ?? 'Erro ao recusar')
      return
    }
    toast.success('Encomenda recusada — cliente notificado')
    router.refresh()
  }

  if (status === 'sent') {
    return (
      <div className="inline-flex items-center gap-2 bg-purple-50 border border-purple-200 px-4 py-2.5 rounded-sm">
        <span className="w-2 h-2 rounded-full bg-purple-500" />
        <span className="text-sm font-medium text-purple-800">
          {isMail ? 'Encomenda enviada ao cliente' : 'Encomenda entregue ao cliente'}
        </span>
      </div>
    )
  }

  if (status === 'paid') {
    return (
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 px-4 py-2.5 rounded-sm">
          <span className="w-2 h-2 rounded-full bg-green-500" />
          <span className="text-sm font-medium text-green-800">Pagamento Confirmado</span>
        </div>

        <div className="p-4 bg-gray-50 border border-gray-200 rounded-sm space-y-3">
          <div>
            <p className="text-[13px] font-semibold text-gray-700 font-medium mb-1">
              {isMail ? 'Prepara o envio' : 'Prepara a entrega'}
            </p>
            <p className="text-xs text-gray-500 leading-relaxed">
              {isMail
                ? 'Quando a encomenda seguir para os correios, marca-a como enviada. O cliente recebe um email a confirmar.'
                : 'Depois de entregares a encomenda em mãos, marca-a como entregue. O cliente recebe um email a confirmar.'}
            </p>
          </div>
          <button
            onClick={handleShip}
            disabled={loading !== null}
            className="bg-[#0D0D0D] text-white text-xs tracking-widest uppercase px-5 py-2.5 rounded-sm hover:bg-[#5C4030] transition-colors disabled:opacity-40"
          >
            {loading === 'ship'
              ? 'A marcar...'
              : isMail
              ? 'Marcar como Enviada'
              : 'Marcar como Entregue'}
          </button>
        </div>
      </div>
    )
  }

  if (status === 'declined') {
    return (
      <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 px-4 py-2.5 rounded-sm">
        <span className="w-2 h-2 rounded-full bg-red-400" />
        <span className="text-sm text-red-700">Esta encomenda foi recusada.</span>
      </div>
    )
  }

  if (status === 'approved') {
    return (
      <div className="flex items-center gap-4">
        <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-200 px-4 py-2.5 rounded-sm">
          <span className="w-2 h-2 rounded-full bg-blue-400" />
          <span className="text-sm text-blue-700">A aguardar pagamento do cliente</span>
        </div>
        <button
          onClick={handleDecline}
          disabled={loading !== null}
          className="text-xs tracking-widest uppercase border border-gray-200 text-gray-600 px-4 py-2.5 rounded-sm hover:border-red-300 hover:text-red-600 transition-colors disabled:opacity-40"
        >
          {loading === 'decline' ? 'A cancelar...' : 'Cancelar Encomenda'}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {isMail && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm space-y-2">
          <p className="text-[11px] font-semibold tracking-wide uppercase text-amber-700 font-medium">
            Envio por Correio — Custo de Envio
          </p>
          <p className="text-xs text-amber-600">
            {suggestedFee != null
              ? `Sugestão calculada pelo peso da encomenda${weightLabel ? ` (${weightLabel})` : ''}. Ajusta se necessário.`
              : 'Peso acima das tarifas configuradas — introduz o valor manualmente.'}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-sm text-[#0D0D0D] font-medium">€</span>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="0,00"
              value={shippingFee}
              onChange={(e) => setShippingFee(e.target.value)}
              className="w-28 border border-amber-300 bg-white rounded-sm px-3 py-1.5 text-sm text-[#0D0D0D] focus:outline-none focus:border-amber-500"
            />
            {suggestedFee != null && shippingFee !== suggestedFee.toFixed(2) && (
              <button
                type="button"
                onClick={() => setShippingFee(suggestedFee.toFixed(2))}
                className="text-[11px] font-semibold tracking-wide uppercase text-amber-700 underline hover:text-amber-900"
              >
                Repor sugestão
              </button>
            )}
          </div>
        </div>
      )}
      <div className="flex gap-3">
        <button
          onClick={handleApprove}
          disabled={loading !== null || (isMail && shippingFee === '')}
          className="bg-[#0D0D0D] text-white text-sm tracking-widest uppercase px-6 py-3 rounded-sm hover:bg-gray-800 transition-colors disabled:opacity-40"
        >
          {loading === 'approve' ? 'A aprovar...' : 'Aprovar Encomenda'}
        </button>
        <button
          onClick={handleDecline}
          disabled={loading !== null}
          className="border border-gray-200 text-gray-600 text-sm tracking-widest uppercase px-6 py-3 rounded-sm hover:border-red-300 hover:text-red-600 transition-colors disabled:opacity-40"
        >
          {loading === 'decline' ? 'A recusar...' : 'Recusar Encomenda'}
        </button>
      </div>
    </div>
  )
}
