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
      toast.error(json.error ?? 'Approval failed')
      return
    }
    toast.success('Order approved — payment email sent to customer')
    router.refresh()
  }

  async function handleDecline() {
    if (!confirm('Decline this order? The customer will be notified and stock will be restored.')) return
    setLoading('decline')
    const res = await fetch(`/api/orders/${orderId}/decline`, { method: 'POST' })
    const json = await res.json()
    setLoading(null)
    if (!res.ok) {
      toast.error(json.error ?? 'Decline failed')
      return
    }
    toast.success('Order declined — customer notified')
    router.refresh()
  }

  if (status === 'paid') {
    return (
      <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 px-4 py-2">
        <span className="w-2 h-2 rounded-full bg-green-500" />
        <span className="text-xs tracking-widest uppercase text-green-800">Payment Confirmed</span>
      </div>
    )
  }

  if (status === 'declined') {
    return (
      <p className="text-xs text-[#8C7D67] tracking-wide">This order has been declined.</p>
    )
  }

  if (status === 'approved') {
    return (
      <div className="flex items-center gap-3">
        <p className="text-xs text-[#8C7D67]">Waiting for customer payment.</p>
        <button
          onClick={handleDecline}
          disabled={loading !== null}
          className="text-[10px] tracking-widest uppercase text-[#8C7D67] hover:text-ink border border-[#A89880] hover:border-ink px-3 py-1.5 transition-colors disabled:opacity-50"
        >
          {loading === 'decline' ? 'Declining...' : 'Cancel Order'}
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
        {loading === 'approve' ? 'Approving...' : 'Approve Order'}
      </button>
      <button
        onClick={handleDecline}
        disabled={loading !== null}
        className="border border-[#A89880] text-ink text-[10px] tracking-widest uppercase px-6 py-2.5 hover:border-ink transition-colors disabled:opacity-50"
      >
        {loading === 'decline' ? 'Declining...' : 'Decline Order'}
      </button>
    </div>
  )
}
