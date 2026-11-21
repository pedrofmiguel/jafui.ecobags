import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { isAdmin } from '@/lib/admin-auth'
import { sendEmail } from '@/lib/resend'
import { processingEmail, emailText } from '@/lib/email-templates'
import { MIGRATION_NEEDED } from '@/lib/orders'

const DEFAULT_SUBJECT = 'Pagamento recebido — Já Fui Ecobags'
const DEFAULT_BODY =
  'Recebemos o teu pagamento. A tua encomenda está agora a ser preparada no atelier e avisamos-te assim que seguir.'

/**
 * Paga → Em processamento: she has the payment and starts preparing the
 * order. The customer is emailed (subject and message in Definições).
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

  // `*`: the email columns only exist once the migration has run; until
  // then the built-in text is used.
  const { data: settings } = await db.from('site_settings').select('*').eq('id', 1).single()

  try {
    await sendEmail(
      order.customer_email,
      settings?.email_processing_subject || DEFAULT_SUBJECT,
      processingEmail({
        customerName: order.customer_name,
        orderId: order.id,
        items: order.items,
        total: Number(order.total),
        shippingFee: Number(order.shipping_fee) > 0 ? Number(order.shipping_fee) : undefined,
        bodyText: settings?.email_processing_body || DEFAULT_BODY,
        text: emailText(settings?.copy),
      })
    )
  } catch (emailErr) {
    // The order has moved on already; do not fail the request over the email.
    console.error('Processing email failed:', emailErr)
  }

  return NextResponse.json({ ok: true })
}
