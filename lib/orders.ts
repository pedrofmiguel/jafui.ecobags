import type { OrderStatus } from '@/types'

/**
 * The `sent` state covers both posting a parcel and handing it over at a
 * market, so its wording depends on how the customer chose to receive it.
 */
export function statusLabel(status: OrderStatus, shippingMethod?: string | null): string {
  if (status === 'sent') return shippingMethod === 'mail' ? 'Enviada' : 'Entregue'

  const labels: Record<Exclude<OrderStatus, 'sent'>, string> = {
    pending_approval: 'Pendente',
    approved: 'Aprovada',
    declined: 'Recusada',
    paid: 'Paga',
  }
  return labels[status]
}

export const STATUS_COLORS: Record<OrderStatus, string> = {
  pending_approval: 'bg-amber-100 text-amber-700 border border-amber-200',
  approved: 'bg-blue-50 text-blue-700 border border-blue-200',
  declined: 'bg-red-50 text-red-700 border border-red-200',
  paid: 'bg-green-50 text-green-700 border border-green-200',
  sent: 'bg-purple-50 text-purple-700 border border-purple-200',
}

/** Dot colour used alongside the badge in list/detail views. */
export const STATUS_DOTS: Record<OrderStatus, string> = {
  pending_approval: 'bg-amber-500',
  approved: 'bg-blue-400',
  declined: 'bg-red-400',
  paid: 'bg-green-500',
  sent: 'bg-purple-500',
}

export function shippingMethodLabel(method?: string | null): string {
  return method === 'mail' ? 'Envio por Correio' : 'Entrega em Mãos'
}
