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
      <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 px-4 py-2.5 rounded-sm">
        <span className="w-2 h-2 rounded-full bg-green-500" />
        <span className="text-sm font-medium text-green-800">Pagamento Confirmado</span>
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
          className="text-xs tracking-widest uppercase border border-gray-200 text-gray-400 px-4 py-2.5 rounded-sm hover:border-red-300 hover:text-red-600 transition-colors disabled:opacity-40"
        >
          {loading === 'decline' ? 'A cancelar...' : 'Cancelar Encomenda'}
        </button>
      </div>
    )
  }

  return (
    <div className="flex gap-3">
      <button
        onClick={handleApprove}
        disabled={loading !== null}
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
  )
}
