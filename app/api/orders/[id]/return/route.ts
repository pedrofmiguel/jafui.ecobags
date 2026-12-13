import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { isAdmin } from '@/lib/admin-auth'
import { sendEmail } from '@/lib/resend'
import { returnedEmail, emailText, emailSubject, orderLocale } from '@/lib/email-templates'
import { linesInLanguage } from '@/lib/order-email'
import { putPiecesBackOnSale } from '@/lib/order-payments'
import { MIGRATION_NEEDED } from '@/lib/orders'

/**
 * Enviada → Devolvida: the order came back. The customer is emailed
 * (its texts in Textos → Emails). With `restock`, its pieces go back
 * on sale; she decides, having seen what state they came back in. The
 * refund is not made here: she makes it in SumUp, where it can be partial.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { restock } = (await req.json().catch(() => ({}))) as { restock?: boolean }

  const db = createServiceClient()
  const { data: order } = await db.from('orders').select('*, items:order_items(*)').eq('id', id).single()
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.status !== 'sent') {
    return NextResponse.json({ error: 'Só uma encomenda enviada ou entregue pode ser devolvida.' }, { status: 400 })
  }

  const now = new Date().toISOString()
  const { data: updated, error } = await db
    .from('orders')
    .update({ status: 'returned', returned_at: now, updated_at: now })
    .eq('id', id)
    .eq('status', 'sent')
    .select('id')

  if (error) {
    console.error('Return update failed:', error)
    const missing = /orders_status_check|returned_at/.test(error.message)
    return NextResponse.json({ error: missing ? MIGRATION_NEEDED : 'Não foi possível atualizar a encomenda.' }, { status: 500 })
  }
  if (!updated?.length) {
    return NextResponse.json({ error: 'A encomenda já não estava como enviada.' }, { status: 409 })
  }

  const restocked = restock ? await putPiecesBackOnSale(db, order.items ?? []) : 0

  // `*`: the older subject and message columns still count (emailText).
  const { data: settings } = await db.from('site_settings').select('*').eq('id', 1).single()
  // In the language the customer shopped in (orders.locale).
  const locale = orderLocale(order)
  const text = emailText(settings, locale)
  try {
    await sendEmail(
      order.customer_email,
      emailSubject(text.returnedSubject, order.id, order.customer_name),
      returnedEmail({
        customerName: order.customer_name,
        orderId: order.id,
        items: await linesInLanguage(db, order.items, locale),
        locale,
        total: Number(order.total),
        shippingFee: Number(order.shipping_fee) > 0 ? Number(order.shipping_fee) : undefined,
        discount: Number(order.discount_amount) > 0 ? Number(order.discount_amount) : undefined,
        text,
      })
    )
  } catch (emailErr) {
    console.error('Return email failed:', emailErr)
  }

  return NextResponse.json({ ok: true, restocked })
}
