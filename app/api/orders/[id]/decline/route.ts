import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getSumUp } from '@/lib/sumup'
import { sendEmail } from '@/lib/resend'
import { declinedEmail } from '@/lib/email-templates'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: order } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', id)
    .single()

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.status === 'declined') {
    return NextResponse.json({ error: 'Order is already declined' }, { status: 400 })
  }

  // If the order was already paid, issue a full refund via SumUp before declining
  if (order.status === 'paid' && order.sumup_transaction_id) {
    try {
      await getSumUp().transactions.refund(order.sumup_transaction_id)
    } catch (refundErr) {
      console.error('SumUp refund failed:', refundErr)
      return NextResponse.json({ error: `Refund failed: ${String(refundErr)}` }, { status: 500 })
    }
  }

  // Restore stock for variant items
  for (const item of (order.items as Array<{ variant_id: string | null; quantity: number }>) ?? []) {
    if (!item.variant_id) continue
    const { data: v } = await supabase
      .from('product_variants')
      .select('stock')
      .eq('id', item.variant_id)
      .single()
    if (v) {
      await supabase
        .from('product_variants')
        .update({ stock: v.stock + item.quantity })
        .eq('id', item.variant_id)
    }
  }

  await supabase
    .from('orders')
    .update({ status: 'declined', updated_at: new Date().toISOString() })
    .eq('id', id)

  const { data: settings } = await supabase
    .from('site_settings')
    .select('email_declined_subject, email_declined_body')
    .eq('id', 1)
    .single()

  const subject = settings?.email_declined_subject ?? 'Update on your order'
  const bodyText = settings?.email_declined_body ?? "We're sorry, but we are unable to fulfil your order at this time."

  try {
    await sendEmail(
      order.customer_email,
      subject,
      declinedEmail({
        customerName: order.customer_name,
        orderId: order.id,
        items: order.items,
        total: Number(order.total),
        bodyText,
      })
    )
  } catch (emailErr) {
    console.error('Decline email failed:', emailErr)
  }

  return NextResponse.json({ ok: true })
}
