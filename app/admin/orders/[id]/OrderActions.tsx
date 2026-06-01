'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import type { OrderStatus } from '@/types'

export function OrderActions({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const router = useRouter()
  const [loading, setLoading] = useState<'approve' | 'decline' | null>(null)

  async function handleApprove() {
    setLoading('approve')
    const res = await fetch(`/api/orders/${orderId}/approve`, { method: 'POST' })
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
    if (!confirm('Recusar esta encomenda? O cliente será notificado e o stock será restaurado.')) return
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

  if (status === 'paid') {
    return (
      <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 px-4 py-2">
        <span className="w-2 h-2 rounded-full bg-green-500" />
        <span className="text-xs tracking-widest uppercase text-green-800">Pagamento Confirmado</span>
      </div>
    )
  }

  if (status === 'declined') {
    return (
      <p className="text-xs text-[#8C7D67] tracking-wide">Esta encomenda foi recusada.</p>
    )
  }

  if (status === 'approved') {
    return (
      <div className="flex items-center gap-3">
        <p className="text-xs text-[#8C7D67]">A aguardar pagamento do cliente.</p>
        <button
          onClick={handleDecline}
          disabled={loading !== null}
          className="text-[10px] tracking-widest uppercase text-[#8C7D67] hover:text-ink border border-[#A89880] hover:border-ink px-3 py-1.5 transition-colors disabled:opacity-50"
        >
          {loading === 'decline' ? 'A recusar...' : 'Cancelar Encomenda'}
        </button>
      </div>
    )
  }

  return (
    <div className="flex gap-3">
      <button
        onClick={handleApprove}
        disabled={loading !== null}
        className="bg-ink text-[#F7F3EE] text-[10px] tracking-widest uppercase px-6 py-2.5 hover:bg-[#8C7D67] transition-colors disabled:opacity-50"
      >
        {loading === 'approve' ? 'A aprovar...' : 'Aprovar Encomenda'}
      </button>
      <button
        onClick={handleDecline}
        disabled={loading !== null}
        className="border border-[#A89880] text-ink text-[10px] tracking-widest uppercase px-6 py-2.5 hover:border-ink transition-colors disabled:opacity-50"
      >
        {loading === 'decline' ? 'A recusar...' : 'Recusar Encomenda'}
      </button>
    </div>
  )
}
