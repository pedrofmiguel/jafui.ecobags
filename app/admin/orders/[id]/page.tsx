import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { OrderActions } from './OrderActions'
import { PendingItemActions } from './PendingItemActions'
import { itemChangesFrom, pieceName } from '@/lib/order-changes'
import { estimateShipping, formatWeight, ratesForZone, DEFAULT_PACKAGING_WEIGHT_G } from '@/lib/shipping'
import { zoneFor, zoneName } from '@/lib/shipping-zones'
import { statusLabel, STATUS_COLORS, shippingMethodLabel, paymentDeadline, paymentExpired } from '@/lib/orders'
import type { OrderStatus, OrderItem, ShippingRate } from '@/types'
import { formatPrice } from '@/lib/format'
import { addressLine } from '@/lib/address'
import { isArranged, marketLink, marketWhen, pickupChoiceFrom } from '@/lib/market-days'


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
  // Pieces she took off or swapped before approving.
  const changes = itemChangesFrom(order.item_changes)
  const pending = status === 'pending_approval'
  // The market a hand-delivered order is collected at, chosen in the checkout.
  const pickup = order.address === '-' ? pickupChoiceFrom(order.pickup_market) : null
  const pickupLink = pickup && !isArranged(pickup) ? marketLink(pickup) : null
  const isPaid = status === 'paid' || status === 'processing' || status === 'sent' || status === 'returned'

  // When each step happened. The later dates only exist once the
  // order-statuses migration has run, and only for steps taken since.
  const when = (iso: string) =>
    new Date(iso).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  const history = [
    { label: 'Pedido feito', at: order.created_at as string | null },
    { label: order.paid_manually ? 'Paga (à mão)' : 'Paga', at: order.paid_at as string | null },
    { label: 'Em processamento', at: order.processing_at as string | null },
    { label: order.shipping_method === 'mail' ? 'Enviada' : 'Entregue', at: order.sent_at as string | null },
    { label: 'Devolvida', at: order.returned_at as string | null },
  ].filter((s): s is { label: string; at: string } => !!s.at)

  // Approved: when the hours to pay end (PAYMENT_WINDOW_HOURS). In Lisbon time: the server's
  // clock is UTC.
  const deadline = paymentDeadline(order)
  const deadlineLabel = deadline
    ? deadline.toLocaleString('pt-PT', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Lisbon',
      })
    : null

  // Suggest a shipping fee from the ordered products' category weights.
  const productIds = items.map((i) => i.product_id).filter((id): id is string => !!id)
  const [{ data: rates }, { data: weighedProducts }, { data: settings }] = await Promise.all([
    supabase.from('shipping_rates').select('*').order('max_weight_g'),
    productIds.length > 0
      ? supabase
          .from('products')
          .select(
            'id, category:product_categories(weight_g), product_variants(id, category:product_categories(weight_g))'
          )
          .in('id', productIds)
      : Promise.resolve({ data: [] }),
    supabase.from('site_settings').select('shipping_packaging_weight_g').eq('id', 1).single(),
  ])

  // Supabase may type the joined relation as an object or a single-element array.
  // Keyed by variant id where present, product id otherwise.
  const weightById = new Map<string, number>()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const weightOf = (row: any) => {
    const c = Array.isArray(row?.category) ? row.category[0] : row?.category
    return c?.weight_g ? Number(c.weight_g) : undefined
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const p of (weighedProducts ?? []) as any[]) {
    const pw = weightOf(p)
    if (pw) weightById.set(p.id, pw)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const v of (p.product_variants ?? []) as any[]) {
      const vw = weightOf(v)
      if (vw) weightById.set(v.id, vw)
    }
  }

  // The same zone the checkout priced it by: country, and postcode in
  // Portugal and Spain. Orders from before the country was asked are
  // mainland Portugal's.
  const zone = zoneFor(order.country, order.postal_code ?? '')
  const suggested = estimateShipping(
    items.map((i) => ({
      quantity: i.quantity,
      // Variant type wins, exactly as it does at checkout.
      weight_g:
        (i.variant_id ? weightById.get(i.variant_id) : undefined) ??
        (i.product_id ? weightById.get(i.product_id) : undefined),
    })),
    ratesForZone((rates ?? []) as ShippingRate[], zone),
    settings?.shipping_packaging_weight_g ?? DEFAULT_PACKAGING_WEIGHT_G
  )

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <Link href="/admin/orders" className="text-[13px] text-gray-600 hover:text-[#0D0D0D] transition-colors">
          ← Encomendas
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3 mt-4">
          <div>
            <h1 className="text-xl font-semibold text-[#0D0D0D]">
              #{order.id.slice(0, 8).toUpperCase()}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              {new Date(order.created_at).toLocaleDateString('pt-PT', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
          <span className={`text-[11px] font-semibold tracking-wide uppercase px-3 py-1 rounded-sm font-medium ${STATUS_COLORS[status]}`}>
            {statusLabel(status, order.shipping_method)}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-white border border-gray-200 rounded-sm p-5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600 mb-4">Ações</p>
        {/* Keyed on the status: each step starts with its own defaults. */}
        <OrderActions
          key={status}
          orderId={order.id}
          status={status}
          shippingMethod={order.shipping_method}
          suggestedFee={suggested.price}
          weightLabel={formatWeight(suggested.weightG)}
          zoneLabel={zone ? zoneName(zone) : null}
          unpriced={suggested.unpriced}
          paymentDueLabel={deadlineLabel}
          paymentExpired={paymentExpired(order)}
          paidManually={!!order.paid_manually}
          wasPaid={!!(order.paid_at || order.sumup_transaction_id || order.paid_manually)}
        />
        {history.length > 1 && (
          <ol className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap gap-x-5 gap-y-1.5">
            {history.map((step) => (
              <li key={step.label} className="text-[13px] text-gray-600">
                <span className="text-[#0D0D0D]">{step.label}</span> · {when(step.at)}
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Payment details: the link while it is awaited, how it was paid after. */}
      {(status === 'approved' || isPaid) && (order.sumup_checkout_url || order.paid_manually) && (
        <div className="bg-white border border-gray-200 rounded-sm p-5 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">
            {isPaid ? 'Pagamento Concluído' : 'Link de Pagamento Enviado'}
          </p>
          {isPaid ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-2 py-1 rounded-sm">
                {order.paid_manually ? 'Marcada como paga à mão (fora do SumUp)' : 'Pago via SumUp'}
              </span>
              {!order.paid_manually && order.sumup_transaction_id && (
                <span className="text-[13px] text-gray-600 font-mono">{order.sumup_transaction_id}</span>
              )}
            </div>
          ) : (
            <a
              href={order.sumup_checkout_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:text-blue-800 underline break-all transition-colors"
            >
              {order.sumup_checkout_url}
            </a>
          )}
        </div>
      )}

      {/* Customer info */}
      <div className="bg-white border border-gray-200 rounded-sm p-5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600 mb-4">Cliente</p>
        <div className="grid grid-cols-[120px_1fr] gap-x-4 gap-y-3 text-sm">
          <span className="text-gray-600">Nome</span>
          <span className="text-[#0D0D0D] font-medium">{order.customer_name}</span>
          <span className="text-gray-600">Email</span>
          <a href={`mailto:${order.customer_email}`} className="text-[#0D0D0D] hover:text-gray-500 transition-colors">
            {order.customer_email}
          </a>
          {order.customer_phone && (
            <>
              <span className="text-gray-600">Telefone</span>
              <span className="text-[#0D0D0D]">{order.customer_phone}</span>
            </>
          )}
          <span className="text-gray-600">Envio</span>
          <span className="text-[#0D0D0D]">
            {shippingMethodLabel(order.shipping_method)}
            {Number(order.shipping_fee) > 0 && (
              <span className="text-gray-600">: {formatPrice(order.shipping_fee)}</span>
            )}
          </span>
          {/* Only worth a line when it is not the usual: her emails to this
              customer go out in English. */}
          {order.locale === 'en' && (
            <>
              <span className="text-gray-600">Língua</span>
              <span className="text-[#0D0D0D]">Inglês: os emails desta encomenda vão em inglês</span>
            </>
          )}
          {order.tracking_number && (
            <>
              <span className="text-gray-600">Seguimento</span>
              <span className="text-[#0D0D0D] font-mono break-all">{order.tracking_number}</span>
            </>
          )}
          {pickup ? (
            <>
              <span className="text-gray-600">Levantamento</span>
              {isArranged(pickup) ? (
                <span className="text-[#0D0D0D]">A combinar por email: nenhuma das datas dava jeito ao cliente</span>
              ) : (
                <span className="text-[#0D0D0D]">
                  {pickupLink ? (
                    <a href={pickupLink} target="_blank" rel="noopener noreferrer" className="font-medium underline underline-offset-2 hover:text-gray-500">
                      {pickup.name}
                    </a>
                  ) : (
                    <span className="font-medium">{pickup.name}</span>
                  )}
                  <span className="block text-gray-600">
                    {[marketWhen(pickup, 'pt'), pickup.place].filter(Boolean).join(' · ')}
                  </span>
                </span>
              )}
            </>
          ) : (
            <>
              <span className="text-gray-600">Morada</span>
              <span className="text-[#0D0D0D]">
                {order.address !== '-' ? addressLine(order) : 'Entrega em mãos (Porto)'}
              </span>
            </>
          )}
          {order.notes && (
            <>
              <span className="text-gray-600">Notas</span>
              <span className="text-[#0D0D0D] whitespace-pre-line">{order.notes}</span>
            </>
          )}
        </div>
      </div>

      {/* Order items */}
      <div className="bg-white border border-gray-200 rounded-sm p-5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600 mb-1">Artigos</p>
        {pending && (
          <p className="text-[13px] text-gray-600 mb-4">
            Se uma peça já não estiver disponível, fala com o cliente e tira-a ou troca-a antes de aprovar.
          </p>
        )}
        <div className={`space-y-3 ${pending ? '' : 'mt-3'}`}>
          {items.map((item) => (
            <div key={item.id} className="py-2 border-b border-gray-50 last:border-0">
              <div className="flex gap-4 items-center">
                <div className="relative w-12 h-14 bg-gray-100 flex-shrink-0 overflow-hidden rounded-sm">
                  {item.image && (
                    <Image src={item.image} alt={item.product_name} fill className="object-cover" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm text-[#0D0D0D] font-medium">{item.product_name}</p>
                  {item.variant_value && (
                    <p className="text-[13px] text-gray-600 mt-0.5">{item.variant_label}: {item.variant_value}</p>
                  )}
                  <p className="text-[13px] text-gray-600 mt-0.5">×{item.quantity}</p>
                </div>
                <p className="text-sm text-[#0D0D0D] font-semibold">{formatPrice(Number(item.price) * item.quantity)}</p>
              </div>
              {pending && (
                <PendingItemActions
                  orderId={order.id}
                  itemId={item.id}
                  name={pieceName(item)}
                  only={items.length === 1}
                  inOrder={items.map((i) => i.variant_id ?? i.product_id).filter((x): x is string => !!x)}
                />
              )}
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-1.5">
          {Number(order.discount_amount) > 0 && (
            <div className="flex justify-between items-baseline">
              <span className="text-sm text-gray-600 tracking-wide">
                Desconto
                {order.coupon_code && (
                  <span className="ml-1.5 font-mono text-xs text-[#5C4030]">{order.coupon_code}</span>
                )}
              </span>
              <span className="text-sm text-green-700">
                −{formatPrice(order.discount_amount)}
              </span>
            </div>
          )}
          <div className="flex justify-between items-baseline">
            <span className="text-sm text-gray-600 tracking-wide">Total</span>
            <span className="text-xl font-bold text-[#0D0D0D]">{formatPrice(order.total)}</span>
          </div>
        </div>
        {changes.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600 mb-2">Alterações ao pedido</p>
            <ul className="space-y-1.5 text-[13px] text-gray-700">
              {changes.map((c) => (
                <li key={c.at + pieceName(c.item)}>
                  {c.kind === 'removed' ? (
                    <>
                      Tirada: <span className="text-[#0D0D0D] font-medium">{pieceName(c.item)}</span>
                    </>
                  ) : (
                    <>
                      Trocada: {pieceName(c.item)} por{' '}
                      <span className="text-[#0D0D0D] font-medium">{pieceName(c.by)}</span> ({formatPrice(c.by.price)})
                    </>
                  )}
                  {c.restocked ? ', voltou à venda' : ''}
                  <span className="text-gray-500"> · {when(c.at)}</span>
                </li>
              ))}
            </ul>
            {pending && <p className="text-xs text-gray-500 mt-2">O cliente vê estas alterações no email de aprovação.</p>}
          </div>
        )}
      </div>
    </div>
  )
}
