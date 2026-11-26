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
    processing: 'Em processamento',
    returned: 'Devolvida',
  }
  return labels[status]
}

/** The order the steps happen in, for the list's tabs. */
export const STATUS_ORDER: OrderStatus[] = [
  'pending_approval',
  'approved',
  'paid',
  'processing',
  'sent',
  'returned',
  'declined',
]

/** The list's tab names, plural. */
export const STATUS_TABS: Record<OrderStatus, string> = {
  pending_approval: 'Pendentes',
  approved: 'Aprovadas',
  paid: 'Pagas',
  processing: 'Em processamento',
  sent: 'Enviadas',
  returned: 'Devolvidas',
  declined: 'Recusadas',
}

export const STATUS_COLORS: Record<OrderStatus, string> = {
  pending_approval: 'bg-amber-100 text-amber-700 border border-amber-200',
  approved: 'bg-blue-50 text-blue-700 border border-blue-200',
  declined: 'bg-red-50 text-red-700 border border-red-200',
  paid: 'bg-green-50 text-green-700 border border-green-200',
  processing: 'bg-teal-50 text-teal-700 border border-teal-200',
  sent: 'bg-purple-50 text-purple-700 border border-purple-200',
  returned: 'bg-gray-100 text-gray-700 border border-gray-300',
}

/** Dot colour used alongside the badge in list/detail views. */
export const STATUS_DOTS: Record<OrderStatus, string> = {
  pending_approval: 'bg-amber-500',
  approved: 'bg-blue-400',
  declined: 'bg-red-400',
  paid: 'bg-green-500',
  processing: 'bg-teal-500',
  sent: 'bg-purple-500',
  returned: 'bg-gray-500',
}

/**
 * Hours a customer has to pay once the order is approved, as the checkout
 * and Como Funciona tell them. The SumUp payment link expires then too.
 * 24 since 23 Nov 2026 (it was 48); the customer-facing texts say the
 * number in words of their own, so they change with it by hand.
 */
export const PAYMENT_WINDOW_HOURS = 24

/**
 * When an approved order's time to pay runs out; null for any other status.
 * Approving is the last change an order awaiting payment gets (paying or
 * cancelling it moves it on), so its updated_at is when it was approved.
 */
export function paymentDeadline(order: { status: string; updated_at?: string | null }): Date | null {
  if (order.status !== 'approved' || !order.updated_at) return null
  return new Date(new Date(order.updated_at).getTime() + PAYMENT_WINDOW_HOURS * 60 * 60 * 1000)
}

/** True when an approved order's time to pay has run out without payment. */
export function paymentExpired(order: { status: string; updated_at?: string | null }, now = Date.now()): boolean {
  const deadline = paymentDeadline(order)
  return deadline !== null && deadline.getTime() < now
}

/**
 * The filter for the backoffice's order search, as a PostgREST "or": the
 * order number as shown everywhere (#A1B2C3D4, the start of its id; with or
 * without the #), or part of the customer's name, email or phone. Null when
 * there is nothing to search for.
 */
export function orderSearchFilter(raw: string): string | null {
  const q = raw.trim().replace(/^#/, '')
  if (!q) return null
  const clauses: string[] = []

  // Quotes, commas and brackets would break the filter; * and % are wildcards.
  const text = q.replace(/[,()"\\*%]/g, ' ').replace(/\s+/g, ' ').trim()
  if (text) {
    for (const column of ['customer_name', 'customer_email', 'customer_phone']) {
      clauses.push(`${column}.ilike."*${text}*"`)
    }
  }

  // A number is the start of the id: every id from …000 to …fff after it.
  const hex = q.toLowerCase().replace(/-/g, '')
  if (/^[0-9a-f]{1,32}$/.test(hex)) {
    const uuid = (s: string) => `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`
    clauses.push(`and(id.gte.${uuid(hex.padEnd(32, '0'))},id.lte.${uuid(hex.padEnd(32, 'f'))})`)
  }

  return clauses.length ? clauses.join(',') : null
}

export function shippingMethodLabel(method?: string | null): string {
  return method === 'mail' ? 'Envio por Correio' : 'Entrega em Mãos'
}

/** The words for a database that has not run the order-statuses migration yet. */
export const MIGRATION_NEEDED =
  'Falta correr a migração supabase/migrations/2026-11-19-order-statuses.sql na base de dados.'
