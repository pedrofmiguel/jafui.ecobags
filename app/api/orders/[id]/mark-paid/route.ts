import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { isAdmin } from '@/lib/admin-auth'

/**
 * "Marcar como paga": for a payment that did not go through SumUp (MB Way,
 * cash at a market). No email: the customer hears next when the order
 * moves to Em processamento.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = createServiceClient()
  const now = new Date().toISOString()
  const mark = (fields: Record<string, unknown>) =>
    db
      .from('orders')
      .update({ status: 'paid', updated_at: now, ...fields })
      .eq('id', id)
      .eq('status', 'approved')
      .select('id')

  let { data: updated, error } = await mark({ paid_at: now, paid_manually: true })
  // Before migrations/2026-11-19-order-statuses.sql there are no such columns.
  if (error && /paid_(at|manually)/.test(error.message)) ({ data: updated, error } = await mark({}))

  if (error) {
    console.error('Mark paid failed:', error)
    return NextResponse.json({ error: 'Não foi possível atualizar a encomenda.' }, { status: 500 })
  }
  if (!updated?.length) {
    return NextResponse.json({ error: 'A encomenda já não estava a aguardar pagamento.' }, { status: 409 })
  }
  return NextResponse.json({ ok: true })
}
