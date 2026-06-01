import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import type { OrderStatus } from '@/types'

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_approval: 'Pendente',
  approved: 'Aprovada',
  declined: 'Recusada',
  paid: 'Paga',
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending_approval: 'bg-amber-100 text-amber-800',
  approved: 'bg-blue-100 text-blue-800',
  declined: 'bg-red-100 text-red-800',
  paid: 'bg-green-100 text-green-800',
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status: filterStatus } = await searchParams
  const supabase = await createClient()

  let query = supabase
    .from('orders')
    .select('id, status, customer_name, customer_email, total, created_at, items:order_items(id)', { count: 'exact' })
    .order('created_at', { ascending: false })

  if (filterStatus && filterStatus !== 'all') {
    query = query.eq('status', filterStatus)
  }

  const { data: orders } = await query

  // Counts per status for tabs
  const { data: counts } = await supabase
    .from('orders')
    .select('status')

  const statusCounts = (counts ?? []).reduce<Record<string, number>>((acc, o) => {
    acc[o.status] = (acc[o.status] ?? 0) + 1
    return acc
  }, {})
  const totalCount = counts?.length ?? 0

  const tabs: Array<{ label: string; value: string; count: number }> = [
    { label: 'Todas', value: 'all', count: totalCount },
    { label: 'Pendentes', value: 'pending_approval', count: statusCounts['pending_approval'] ?? 0 },
    { label: 'Aprovadas', value: 'approved', count: statusCounts['approved'] ?? 0 },
    { label: 'Pagas', value: 'paid', count: statusCounts['paid'] ?? 0 },
    { label: 'Recusadas', value: 'declined', count: statusCounts['declined'] ?? 0 },
  ]

  const activeTab = filterStatus ?? 'all'

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-light tracking-[0.1em] uppercase text-ink">Encomendas</h1>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 mb-6 border-b border-[#A89880]/30 overflow-x-auto">
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={tab.value === 'all' ? '/admin/orders' : `/admin/orders?status=${tab.value}`}
            className={`px-4 py-2 text-[10px] tracking-widest uppercase transition-colors border-b-2 -mb-px ${
              activeTab === tab.value
                ? 'border-ink text-ink'
                : 'border-transparent text-[#8C7D67] hover:text-ink'
            }`}
          >
            {tab.label}
            {tab.count > 0 && (
              <span className="ml-1.5 text-[9px] bg-[#D5C5B0] text-ink px-1.5 py-0.5">{tab.count}</span>
            )}
          </Link>
        ))}
      </div>

      {!orders || orders.length === 0 ? (
        <p className="text-sm text-[#8C7D67]">Nenhuma encomenda encontrada.</p>
      ) : (
        <div className="bg-[#D5C5B0] overflow-hidden overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-[#A89880]/40">
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Encomenda</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Cliente</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Data</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Artigos</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Total</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Estado</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order, i) => (
                <tr
                  key={order.id}
                  className={`border-b border-[#A89880]/20 ${i % 2 !== 0 ? 'bg-[#C4B49C]/30' : ''}`}
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-mono text-xs text-ink hover:text-[#8C7D67] transition-colors"
                    >
                      #{order.id.slice(0, 8).toUpperCase()}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${order.id}`} className="block hover:text-[#8C7D67] transition-colors">
                      <p className="text-ink text-sm">{order.customer_name}</p>
                      <p className="text-[11px] text-[#8C7D67]">{order.customer_email}</p>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-[#8C7D67] text-xs">
                    {new Date(order.created_at).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-4 py-3 text-[#8C7D67] text-xs">
                    {(order.items as Array<{ id: string }>).length}
                  </td>
                  <td className="px-4 py-3 text-ink text-sm font-medium">
                    €{Number(order.total).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-[9px] tracking-widest uppercase px-2 py-0.5 ${STATUS_COLORS[order.status as OrderStatus]}`}>
                      {STATUS_LABELS[order.status as OrderStatus]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
