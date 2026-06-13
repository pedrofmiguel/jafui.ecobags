import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { QuickOrderActions } from './QuickOrderActions'
import type { OrderStatus } from '@/types'

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_approval: 'Pendente',
  approved: 'Aprovada',
  declined: 'Recusada',
  paid: 'Paga',
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending_approval: 'bg-amber-100 text-amber-700 border border-amber-200',
  approved: 'bg-blue-50 text-blue-700 border border-blue-200',
  declined: 'bg-red-50 text-red-700 border border-red-200',
  paid: 'bg-green-50 text-green-700 border border-green-200',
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

  const { data: counts } = await supabase.from('orders').select('status')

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
        <h1 className="text-xl font-semibold text-[#0D0D0D]">Encomendas</h1>
      </div>

      {/* Status tabs */}
      <div className="flex gap-0 mb-6 border-b border-gray-200 overflow-x-auto">
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={tab.value === 'all' ? '/admin/orders' : `/admin/orders?status=${tab.value}`}
            className={`px-4 py-2.5 text-xs tracking-widest uppercase transition-colors border-b-2 -mb-px whitespace-nowrap ${
              activeTab === tab.value
                ? 'border-[#0D0D0D] text-[#0D0D0D] font-medium'
                : 'border-transparent text-gray-400 hover:text-[#0D0D0D]'
            }`}
          >
            {tab.label}
            {tab.count > 0 && (
              <span className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded-sm ${
                tab.value === 'pending_approval' && tab.count > 0
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-gray-100 text-gray-500'
              }`}>
                {tab.count}
              </span>
            )}
          </Link>
        ))}
      </div>

      {!orders || orders.length === 0 ? (
        <p className="text-sm text-gray-400 py-8">Nenhuma encomenda encontrada.</p>
      ) : (
        <div className="bg-white border border-gray-200 rounded-sm overflow-hidden overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-gray-400 font-medium">Encomenda</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-gray-400 font-medium">Cliente</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-gray-400 font-medium">Data</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-gray-400 font-medium">Artigos</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-gray-400 font-medium">Total</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-gray-400 font-medium">Estado</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-gray-400 font-medium">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-4 py-3.5">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-mono text-xs text-[#0D0D0D] hover:text-gray-500 transition-colors font-medium"
                    >
                      #{order.id.slice(0, 8).toUpperCase()}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5">
                    <Link href={`/admin/orders/${order.id}`} className="block hover:text-gray-500 transition-colors">
                      <p className="text-[#0D0D0D] text-sm font-medium">{order.customer_name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{order.customer_email}</p>
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 text-gray-400 text-xs">
                    {new Date(order.created_at).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-4 py-3.5 text-gray-500 text-sm">
                    {(order.items as Array<{ id: string }>).length}
                  </td>
                  <td className="px-4 py-3.5 text-[#0D0D0D] text-sm font-semibold">
                    €{Number(order.total).toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`text-[10px] tracking-wide uppercase px-2 py-0.5 rounded-sm font-medium ${STATUS_COLORS[order.status as OrderStatus]}`}>
                      {STATUS_LABELS[order.status as OrderStatus]}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <QuickOrderActions orderId={order.id} status={order.status as OrderStatus} />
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
