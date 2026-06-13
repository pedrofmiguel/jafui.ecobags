'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Link from 'next/link'
import type { OrderStatus } from '@/types'

export function QuickOrderActions({ orderId, status }: { orderId: string; status: OrderStatus }) {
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
    toast.success('Encomenda aprovada — email enviado ao cliente')
    router.refresh()
  }

  async function handleDecline() {
    if (!confirm('Recusar esta encomenda? O cliente será notificado.')) return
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

  if (status === 'pending_approval') {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={handleApprove}
          disabled={loading !== null}
          className="text-[10px] tracking-widest uppercase bg-[#0D0D0D] text-white px-3 py-1.5 hover:bg-gray-700 transition-colors disabled:opacity-40"
        >
          {loading === 'approve' ? '...' : 'Aprovar'}
        </button>
        <button
          onClick={handleDecline}
          disabled={loading !== null}
          className="text-[10px] tracking-widest uppercase border border-gray-300 text-gray-500 px-3 py-1.5 hover:border-red-300 hover:text-red-600 transition-colors disabled:opacity-40"
        >
          {loading === 'decline' ? '...' : 'Recusar'}
        </button>
      </div>
    )
  }

  if (status === 'approved') {
    return (
      <div className="flex items-center gap-2">
        <Link
          href={`/admin/orders/${orderId}`}
          className="text-[10px] tracking-widest uppercase text-gray-400 hover:text-[#0D0D0D] transition-colors"
        >
          Ver →
        </Link>
        <button
          onClick={handleDecline}
          disabled={loading !== null}
          className="text-[10px] tracking-widest uppercase border border-gray-200 text-gray-400 px-3 py-1.5 hover:border-red-300 hover:text-red-600 transition-colors disabled:opacity-40"
        >
          {loading === 'decline' ? '...' : 'Cancelar'}
        </button>
      </div>
    )
  }

  return (
    <Link
      href={`/admin/orders/${orderId}`}
      className="text-[10px] tracking-widest uppercase text-gray-400 hover:text-[#0D0D0D] transition-colors"
    >
      Ver →
    </Link>
  )
}
