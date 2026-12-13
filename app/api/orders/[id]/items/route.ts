import { NextRequest, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/admin-auth'
import { createServiceClient } from '@/lib/supabase/service'
import { putBack, takePiece, type StockProduct } from '@/lib/stock'
import { putPiecesBackOnSale } from '@/lib/order-payments'
import { isSoldOut, variantAvailable, variantImages } from '@/lib/products'
import {
  ITEM_CHANGES_MIGRATION,
  itemChangesFrom,
  snapshotOf,
  totalsFor,
  type ItemChange,
  type ItemSnapshot,
} from '@/lib/order-changes'
import type { Coupon, OrderItem, ProductVariant } from '@/types'

/**
 * Changes a pending order's pieces before she approves it (client, 9 Dec
 * 2026): when a piece turns out to be gone, she talks to the customer and
 * then either
 *  - `remove`: takes it off the order, or
 *  - `replace`: swaps it for another piece from the shop (`productId`, and
 *    `variantId` for a product sold by variant), set aside here as the
 *    checkout does.
 * The total and the coupon's discount follow (lib/order-changes.ts), and the
 * change is kept on the order for the approval email. With `restock`, the
 * piece that left goes back on sale; by default it stays sold out, as a
 * piece that is gone.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // Orders are for admin accounts only (lib/staff.ts).
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as {
    action?: string
    itemId?: unknown
    productId?: unknown
    variantId?: unknown
    restock?: unknown
  }
  const { action, itemId } = body
  const restock = body.restock === true
  if ((action !== 'remove' && action !== 'replace') || typeof itemId !== 'string') {
    return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
  }

  const db = createServiceClient()
  const { data: order } = await db.from('orders').select('*, items:order_items(*)').eq('id', id).single()
  if (!order) return NextResponse.json({ error: 'Encomenda não encontrada.' }, { status: 404 })
  // After approval the customer has a payment link for the total: it cannot change under it.
  if (order.status !== 'pending_approval') {
    return NextResponse.json(
      { error: 'Só se podem mudar as peças de uma encomenda pendente, antes de a aprovares.' },
      { status: 400 }
    )
  }
  // `*` brings every column the order has: without this one, nothing could be recorded.
  if (!('item_changes' in order)) {
    return NextResponse.json({ error: `Falta correr ${ITEM_CHANGES_MIGRATION} no Supabase.` }, { status: 500 })
  }

  const items = (order.items ?? []) as OrderItem[]
  const item = items.find((i) => i.id === itemId)
  if (!item) {
    return NextResponse.json({ error: 'Esta peça já não está no pedido. Atualiza a página.' }, { status: 404 })
  }

  let coupon: Pick<Coupon, 'discount_type' | 'discount_value'> | null = null
  if (order.coupon_code) {
    const { data } = await db
      .from('coupons')
      .select('discount_type, discount_value')
      .eq('code', order.coupon_code)
      .maybeSingle()
    coupon = data ?? null
  }
  const now = new Date().toISOString()
  const changes = itemChangesFrom(order.item_changes)
  const before = { total: order.total, discount_amount: order.discount_amount, item_changes: order.item_changes }

  /**
   * The order's new money and the change, written only while it is still
   * pending: a click landing as it is approved must not change it.
   */
  async function record(lines: ItemSnapshot[], change: ItemChange) {
    const totals = totalsFor(lines, coupon, !!order.coupon_code, Number(order.discount_amount) || 0)
    const { data: updated, error } = await db
      .from('orders')
      .update({ total: totals.total, discount_amount: totals.discount, item_changes: [...changes, change], updated_at: now })
      .eq('id', id)
      .eq('status', 'pending_approval')
      .select('id')
    if (error) console.error('Recording the order change failed:', error)
    return !error && !!updated?.length ? totals : null
  }

  /** Back to how the order was, when its line could not be changed after all. */
  async function undo() {
    const { error } = await db.from('orders').update(before).eq('id', id)
    if (error) console.error('Undoing the order change failed:', error)
  }

  const changedMeanwhile = NextResponse.json(
    { error: 'A encomenda mudou entretanto. Atualiza a página e tenta outra vez.' },
    { status: 409 }
  )

  if (action === 'remove') {
    if (items.length === 1) {
      return NextResponse.json(
        { error: 'É a única peça do pedido. Para a tirar, recusa a encomenda.' },
        { status: 400 }
      )
    }
    const rest = items.filter((i) => i.id !== itemId).map(snapshotOf)
    const totals = await record(rest, { kind: 'removed', item: snapshotOf(item), restocked: restock, at: now })
    if (!totals) return changedMeanwhile

    const { error: deleteError } = await db.from('order_items').delete().eq('id', itemId).eq('order_id', id)
    if (deleteError) {
      console.error('Taking the piece off the order failed:', deleteError)
      await undo()
      return NextResponse.json({ error: 'Não foi possível tirar a peça. Tenta outra vez.' }, { status: 500 })
    }
    const restocked = restock ? await putPiecesBackOnSale(db, [item]) : 0
    return NextResponse.json({ ok: true, total: totals.total, restocked })
  }

  // replace
  const productId = typeof body.productId === 'string' ? body.productId : null
  const variantId = typeof body.variantId === 'string' && body.variantId ? body.variantId : null
  if (!productId) return NextResponse.json({ error: 'Escolhe a peça nova.' }, { status: 400 })
  // One of each piece per order, as at the checkout.
  const piece = variantId ?? productId
  if (items.some((i) => (i.variant_id ?? i.product_id) === piece)) {
    return NextResponse.json({ error: 'Essa peça já está no pedido.' }, { status: 400 })
  }

  // `*`: products.stock only exists once migrations/2026-11-19-stock-sells-out.sql has run.
  const { data: product } = await db
    .from('products')
    .select('*, variants:product_variants(*)')
    .eq('id', productId)
    .maybeSingle()
  const gone = NextResponse.json({ error: 'Essa peça já não está disponível. Escolhe outra.' }, { status: 409 })
  if (!product || product.is_active === false) return gone

  const variants = (product.variants ?? []) as ProductVariant[]
  let price = Number(product.price)
  let variant: ProductVariant | null = null
  if (variants.length) {
    // A product with variants is sold as one of them, never on its own.
    variant = variantId ? variants.find((v) => v.id === variantId) ?? null : null
    if (!variant || !variantAvailable(variant)) return gone
    price += Number(variant.price_modifier)
  } else if (variantId || isSoldOut({ variants: [], stock: product.stock })) {
    return gone
  }

  // Set aside now, so nobody else buys it while she approves.
  const taken = await takePiece(db, product as StockProduct, variant?.id ?? null)
  if (!taken) return gone
  const giveBack = () => (taken === 'untracked' ? Promise.resolve() : putBack(db, [taken]))

  const by: ItemSnapshot = {
    product_id: product.id,
    variant_id: variant?.id ?? null,
    product_name: product.name,
    variant_label: variant?.label ?? null,
    variant_value: variant?.value ?? null,
    price: Math.round(price * 100) / 100,
    quantity: 1,
    // As the checkout keeps it: the variant's lead photo, else the product's.
    image: (variant ? variantImages(variant)[0] : undefined) ?? product.images?.[0] ?? null,
  }
  const lines = items.map((i) => (i.id === itemId ? by : snapshotOf(i)))
  const totals = await record(lines, { kind: 'replaced', item: snapshotOf(item), by, restocked: restock, at: now })
  if (!totals) {
    await giveBack()
    return changedMeanwhile
  }

  // The line becomes the new piece, in place.
  const { data: swapped, error: swapError } = await db
    .from('order_items')
    .update(by)
    .eq('id', itemId)
    .eq('order_id', id)
    .select('id')
  if (swapError || !swapped?.length) {
    console.error('Swapping the piece failed:', swapError)
    await undo()
    await giveBack()
    return NextResponse.json({ error: 'Não foi possível trocar a peça. Tenta outra vez.' }, { status: 500 })
  }
  const restocked = restock ? await putPiecesBackOnSale(db, [item]) : 0
  return NextResponse.json({ ok: true, total: totals.total, restocked })
}
