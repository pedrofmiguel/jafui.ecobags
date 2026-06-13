import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getSumUp } from '@/lib/sumup'
import { sendEmail } from '@/lib/resend'
import { declinedEmail } from '@/lib/email-templates'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // Auth check via anon client (reads session cookie)
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // All DB operations via service client (bypasses RLS)
  const supabase = createServiceClient()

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

  // Zero out stock and deactivate products — declined means item is no longer available
  const items = (order.items as Array<{ variant_id: string | null; product_id: string | null }>) ?? []

  const variantIds = items.filter((i) => i.variant_id).map((i) => i.variant_id!)
  const productIds = [...new Set(items.filter((i) => i.product_id).map((i) => i.product_id!))]

  if (variantIds.length > 0) {
    await supabase.from('product_variants').update({ stock: 0 }).in('id', variantIds)
  }
  if (productIds.length > 0) {
    await supabase.from('products').update({ is_active: false }).in('id', productIds)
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

  const subject = settings?.email_declined_subject ?? 'Atualização sobre o teu pedido — Jafui Ecobags'
  const bodyText = settings?.email_declined_body ?? 'Lamentamos, mas não nos foi possível satisfazer o teu pedido neste momento devido à disponibilidade de stock.'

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
