import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { isAdmin } from '@/lib/admin-auth'
import { confirmSumUpPayment } from '@/lib/order-payments'

/**
 * "Verificar pagamento": asks SumUp whether the customer has paid, and marks
 * the order paid if so. For when SumUp's notification never arrived.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { result } = await confirmSumUpPayment(createServiceClient(), { orderId: id })
  return NextResponse.json({ result })
}
