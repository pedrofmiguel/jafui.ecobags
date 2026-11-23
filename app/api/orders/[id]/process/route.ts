import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { isAdmin } from '@/lib/admin-auth'
import { sendEmail } from '@/lib/resend'
import { processingEmail, emailText, emailSubject } from '@/lib/email-templates'
import { MIGRATION_NEEDED } from '@/lib/orders'

/**
 * Paga → Em processamento: she has the payment and starts preparing the
 * order. The customer is emailed (its texts in Textos → Emails).
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = createServiceClient()
  const { data: order } = await db.from('orders').select('*, items:order_items(*)').eq('id', id).single()
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.status !== 'paid') {
    return NextResponse.json({ error: 'Só uma encomenda paga pode passar a em processamento.' }, { status: 400 })
  }

  const now = new Date().toISOString()
  // Guarded on status so a double click cannot send the email twice.
  const { data: updated, error } = await db
    .from('orders')
    .update({ status: 'processing', processing_at: now, updated_at: now })
    .eq('id', id)
    .eq('status', 'paid')
    .select('id')

  if (error) {
    console.error('Processing update failed:', error)
    const missing = /orders_status_check|processing_at/.test(error.message)
    return NextResponse.json({ error: missing ? MIGRATION_NEEDED : 'Não foi possível atualizar a encomenda.' }, { status: 500 })
  }
  if (!updated?.length) {
    return NextResponse.json({ error: 'A encomenda já não estava paga à espera.' }, { status: 409 })
  }

  // `*`: the older subject and message columns still count (emailText).
  const { data: settings } = await db.from('site_settings').select('*').eq('id', 1).single()
  const text = emailText(settings)

  try {
    await sendEmail(
      order.customer_email,
      emailSubject(text.processingSubject, order.id, order.customer_name),
      processingEmail({
        customerName: order.customer_name,
        orderId: order.id,
        items: order.items,
        total: Number(order.total),
        shippingFee: Number(order.shipping_fee) > 0 ? Number(order.shipping_fee) : undefined,
        text,
      })
    )
  } catch (emailErr) {
    // The order has moved on already; do not fail the request over the email.
    console.error('Processing email failed:', emailErr)
  }

  return NextResponse.json({ ok: true })
}
