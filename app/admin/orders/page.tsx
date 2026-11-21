import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import {
  statusLabel,
  STATUS_COLORS,
  STATUS_ORDER,
  STATUS_TABS,
  shippingMethodLabel,
  paymentExpired,
  orderSearchFilter,
} from '@/lib/orders'
import { OrderSearch } from './OrderSearch'
import { AutoRefresh } from '../AutoRefresh'
import type { OrderStatus } from '@/types'
import { formatPrice } from '@/lib/format'

interface OrderRow {
  id: string
  status: OrderStatus
  customer_name: string
  customer_email: string
  total: number
  shipping_method: string | null
  created_at: string
  updated_at: string
  items: Array<{ id: string }>
}

/** Under the status of an approved order whose 48 hours to pay have passed. */
function ExpiredTag() {
  return (
    <span className="block mt-1 text-[11px] text-amber-700 whitespace-nowrap">Prazo de pagamento expirado</span>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>
}) {
  const { status: filterStatus, q: rawQuery } = await searchParams
  const q = (rawQuery ?? '').trim()
  const search = orderSearchFilter(q)
  const supabase = await createClient()

  let query = supabase
    .from('orders')
    .select(
      'id, status, customer_name, customer_email, total, shipping_method, created_at, updated_at, items:order_items(id)'
    )
    .order('created_at', { ascending: false })

  if (filterStatus && filterStatus !== 'all') {
    query = query.eq('status', filterStatus)
  }
  if (search) query = query.or(search)

  const { data } = await query
  const orders = (data ?? []) as unknown as OrderRow[]

  // Every order: what is waiting on her does not depend on a search.
  const { data: counts } = await supabase.from('orders').select('status, updated_at')
  // The tabs count what the search finds in each status.
  const { data: found } = search ? await supabase.from('orders').select('status').or(search) : { data: counts }

  const tally = (rows: Array<{ status: string }> | null) =>
    (rows ?? []).reduce<Record<string, number>>((acc, o) => {
      acc[o.status] = (acc[o.status] ?? 0) + 1
      return acc
    }, {})
  const statusCounts = tally(counts)
  const foundCounts = tally(found)
  // Approved, the 48 hours to pay gone by: waiting on her to cancel them.
  const expiredCount = (counts ?? []).filter((o) => paymentExpired(o)).length

  const tabs = [
    { label: 'Todas', value: 'all', count: found?.length ?? 0 },
    ...STATUS_ORDER.map((s) => ({ label: STATUS_TABS[s], value: s, count: foundCounts[s] ?? 0 })),
  ]

  const activeTab = filterStatus ?? 'all'

  // A tab keeps the search; clearing the search keeps the tab.
  const href = (status: string, withSearch = true) => {
    const params = new URLSearchParams()
    if (status !== 'all') params.set('status', status)
    if (withSearch && q) params.set('q', q)
    return params.size ? `/admin/orders?${params}` : '/admin/orders'
  }

  // What is waiting on her: paid orders to start preparing, orders being
  // prepared to send.
  const waiting = [
    { status: 'paid', count: statusCounts['paid'] ?? 0, label: 'por preparar' },
    { status: 'processing', count: statusCounts['processing'] ?? 0, label: 'por enviar' },
  ].filter((w) => w.count > 0 && activeTab !== w.status)

  return (
    <div>
      <AutoRefresh />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-xl font-semibold text-[#0D0D0D]">Encomendas</h1>
        <div className="flex flex-wrap gap-2">
          {expiredCount > 0 && (
            <Link
              href="/admin/orders?status=approved"
              className="text-[11px] font-semibold tracking-wide uppercase bg-amber-50 border border-amber-300 text-amber-800 px-3 py-1.5 rounded-sm hover:border-amber-500 transition-colors"
            >
              {expiredCount} sem pagamento, por cancelar →
            </Link>
          )}
          {waiting.map((w) => (
            <Link
              key={w.status}
              href={`/admin/orders?status=${w.status}`}
              className="text-[11px] font-semibold tracking-wide uppercase bg-green-50 border border-green-200 text-green-800 px-3 py-1.5 rounded-sm hover:border-green-400 transition-colors"
            >
              {w.count} {w.label} →
            </Link>
          ))}
        </div>
      </div>

      <OrderSearch query={q} status={activeTab} />

      {/* Status tabs */}
      <div className="flex gap-0 mb-6 border-b border-gray-200 overflow-x-auto">
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={href(tab.value)}
            className={`px-4 py-2.5 text-xs tracking-widest uppercase transition-colors border-b-2 -mb-px whitespace-nowrap ${
              activeTab === tab.value
                ? 'border-[#0D0D0D] text-[#0D0D0D] font-medium'
                : 'border-transparent text-gray-600 hover:text-[#0D0D0D]'
            }`}
          >
            {tab.label}
            {tab.count > 0 && (
              <span
                className={`ml-1.5 text-[11px] px-1.5 py-0.5 rounded-sm ${
                  tab.value === 'pending_approval'
                    ? 'bg-amber-100 text-amber-700'
                    : tab.value === 'paid' || tab.value === 'processing'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-500'
                }`}
              >
                {tab.count}
              </span>
            )}
          </Link>
        ))}
      </div>

      {q && orders.length > 0 && (
        <p className="text-[13px] text-gray-600 mb-3">
          {orders.length} {orders.length === 1 ? 'encomenda encontrada' : 'encomendas encontradas'} para «{q}»
        </p>
      )}

      {orders.length === 0 ? (
        q ? (
          <p className="text-sm text-gray-600 py-8">
            Nenhuma encomenda encontrada para «{q}»
            {activeTab !== 'all' ? ' neste separador' : ''}.{' '}
            {activeTab !== 'all' && (found?.length ?? 0) > 0 ? (
              <Link href={href('all')} className="underline underline-offset-4 hover:text-[#0D0D0D]">
                Procurar em todas
              </Link>
            ) : (
              <Link href={href(activeTab, false)} className="underline underline-offset-4 hover:text-[#0D0D0D]">
                Limpar pesquisa
              </Link>
            )}
          </p>
        ) : (
          <p className="text-sm text-gray-600 py-8">Nenhuma encomenda encontrada.</p>
        )
      ) : (
        <>
          {/* ── Mobile: cards ── */}
          <div className="flex flex-col gap-3 md:hidden">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/admin/orders/${order.id}`}
                className="block bg-white border border-gray-200 rounded-sm p-4 hover:border-[#0D0D0D] transition-colors"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-[#0D0D0D] font-medium">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="text-[13px] text-gray-600 mt-0.5">{formatDate(order.created_at)}</p>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <span
                      className={`text-[11px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-sm font-medium ${
                        STATUS_COLORS[order.status]
                      }`}
                    >
                      {statusLabel(order.status, order.shipping_method)}
                    </span>
                    {paymentExpired(order) && <ExpiredTag />}
                  </div>
                </div>

                <p className="text-sm text-[#0D0D0D] font-medium truncate">{order.customer_name}</p>
                <p className="text-[13px] text-gray-600 truncate">{order.customer_email}</p>

                <div className="flex items-end justify-between gap-3 mt-3 pt-3 border-t border-gray-100">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">
                      {order.items.length} {order.items.length === 1 ? 'artigo' : 'artigos'}
                    </p>
                    <p className="text-[13px] text-gray-600 mt-0.5">
                      {shippingMethodLabel(order.shipping_method)}
                    </p>
                  </div>
                  <p className="text-base font-bold text-[#0D0D0D] tabular-nums">
                    {formatPrice(order.total)}
                  </p>
                </div>

                <span className="mt-3 block text-center text-[11px] font-semibold tracking-wide uppercase border border-gray-200 text-gray-500 py-2 rounded-sm">
                  Ver detalhes →
                </span>
              </Link>
            ))}
          </div>

          {/* ── Desktop: table ── */}
          <div className="hidden md:block bg-white border border-gray-200 rounded-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {['Encomenda', 'Cliente', 'Data', 'Envio', 'Artigos', 'Total', 'Estado', ''].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-gray-600 font-medium"
                      >
                        {h}
                      </th>
                    )
                  )}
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
                      <p className="text-[#0D0D0D] text-sm font-medium">{order.customer_name}</p>
                      <p className="text-[13px] text-gray-600 mt-0.5">{order.customer_email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-gray-600 text-xs whitespace-nowrap">
                      {formatDate(order.created_at)}
                    </td>
                    <td className="px-4 py-3.5 text-gray-500 text-xs">
                      {order.shipping_method === 'mail' ? 'Correio' : 'Em mãos'}
                    </td>
                    <td className="px-4 py-3.5 text-gray-500 text-sm tabular-nums">
                      {order.items.length}
                    </td>
                    <td className="px-4 py-3.5 text-[#0D0D0D] text-sm font-semibold tabular-nums">
                      {formatPrice(order.total)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-[11px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-sm font-medium whitespace-nowrap ${
                          STATUS_COLORS[order.status]
                        }`}
                      >
                        {statusLabel(order.status, order.shipping_method)}
                      </span>
                      {paymentExpired(order) && <ExpiredTag />}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-[11px] font-semibold tracking-wide uppercase border border-gray-200 text-gray-500 px-3 py-1.5 rounded-sm hover:border-[#0D0D0D] hover:text-[#0D0D0D] transition-colors whitespace-nowrap"
                      >
                        Ver detalhes
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
