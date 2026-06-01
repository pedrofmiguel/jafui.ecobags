import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { OrderActions } from './OrderActions'
import type { OrderStatus, OrderItem } from '@/types'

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

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: order } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', id)
    .single()

  if (!order) notFound()

  const status = order.status as OrderStatus
  const items = (order.items ?? []) as OrderItem[]

  return (
    <div className="max-w-3xl space-y-8">
      {/* Header */}
      <div>
        <Link href="/admin/orders" className="text-[10px] tracking-widest uppercase text-[#8C7D67] hover:text-ink transition-colors">
          ← Encomendas
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3 mt-4">
          <div>
            <h1 className="text-2xl font-light tracking-[0.1em] uppercase text-ink">
              Encomenda #{order.id.slice(0, 8).toUpperCase()}
            </h1>
            <p className="text-xs text-[#8C7D67] mt-1">
              {new Date(order.created_at).toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <span className={`text-[9px] tracking-widest uppercase px-3 py-1 ${STATUS_COLORS[status]}`}>
            {STATUS_LABELS[status]}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-[#D5C5B0] p-5">
        <p className="text-[10px] tracking-widest uppercase text-[#8C7D67] mb-3">Ações</p>
        <OrderActions orderId={order.id} status={status} />
      </div>

      {/* Payment details (if approved or paid) */}
      {(status === 'approved' || status === 'paid') && order.sumup_checkout_url && (
        <div className="bg-[#EDE5D8] border border-[#D5C5B0] p-5 space-y-3">
          <p className="text-[10px] tracking-widest uppercase text-[#8C7D67]">
            {status === 'paid' ? 'Pagamento Concluído' : 'Link de Pagamento Enviado'}
          </p>
          {status === 'paid' ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-green-700 bg-green-100 px-2 py-1">Pago via SumUp</span>
              {order.sumup_transaction_id && (
                <span className="text-[11px] text-[#8C7D67] font-mono">{order.sumup_transaction_id}</span>
              )}
            </div>
          ) : (
            <a
              href={order.sumup_checkout_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs underline text-ink hover:text-[#8C7D67] transition-colors break-all"
            >
              {order.sumup_checkout_url}
            </a>
          )}
        </div>
      )}

      {/* Customer info */}
      <div className="bg-[#D5C5B0] p-5">
        <p className="text-[10px] tracking-widest uppercase text-[#8C7D67] mb-3">Cliente</p>
        <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <span className="text-[#8C7D67]">Nome</span>
          <span className="text-ink">{order.customer_name}</span>
          <span className="text-[#8C7D67]">Email</span>
          <a href={`mailto:${order.customer_email}`} className="text-ink hover:text-[#8C7D67] transition-colors">{order.customer_email}</a>
          {order.customer_phone && (
            <>
              <span className="text-[#8C7D67]">Telefone</span>
              <span className="text-ink">{order.customer_phone}</span>
            </>
          )}
          <span className="text-[#8C7D67]">Morada</span>
          <span className="text-ink">{order.address}, {order.city} {order.postal_code}</span>
          {order.notes && (
            <>
              <span className="text-[#8C7D67]">Notas</span>
              <span className="text-ink">{order.notes}</span>
            </>
          )}
        </div>
      </div>

      {/* Order items */}
      <div className="bg-[#D5C5B0] p-5">
        <p className="text-[10px] tracking-widest uppercase text-[#8C7D67] mb-4">Artigos</p>
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex gap-4 items-center">
              <div className="relative w-12 h-14 bg-[#C4B49C] flex-shrink-0 overflow-hidden">
                {item.image && (
                  <Image src={item.image} alt={item.product_name} fill className="object-cover" />
                )}
              </div>
              <div className="flex-1">
                <p className="text-sm text-ink">{item.product_name}</p>
                {item.variant_value && (
                  <p className="text-[11px] text-[#8C7D67]">{item.variant_label}: {item.variant_value}</p>
                )}
                <p className="text-[11px] text-[#8C7D67]">×{item.quantity}</p>
              </div>
              <p className="text-sm text-ink font-medium">€{(Number(item.price) * item.quantity).toFixed(2)}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-[#A89880]/40 flex justify-between text-sm">
          <span className="text-[#8C7D67] tracking-wide">Total</span>
          <span className="text-ink font-medium text-base">€{Number(order.total).toFixed(2)}</span>
        </div>
      </div>
    </div>
  )
}
