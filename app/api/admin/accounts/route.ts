import { NextRequest, NextResponse } from 'next/server'
import { getStaff } from '@/lib/admin-auth'
import { createServiceClient } from '@/lib/supabase/service'

/**
 * Contas: an admin gives an account its backoffice role ("admin" or
 * "editor"), or takes it away (null). Written with the service key: the
 * browser can never write roles itself (staff has no write policy).
 */
export async function POST(req: NextRequest) {
  const me = await getStaff()
  if (me.role !== 'admin' || !me.userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { userId, role } = (await req.json().catch(() => ({}))) as { userId?: unknown; role?: unknown }
  if (typeof userId !== 'string' || !(role === 'admin' || role === 'editor' || role === null)) {
    return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
  }
  // So there is always an admin left: the one making the change.
  if (userId === me.userId) {
    return NextResponse.json(
      { error: 'Não podes mudar o acesso da tua própria conta. Pede a outro administrador.' },
      { status: 400 }
    )
  }

  const db = createServiceClient()
  const { data: found, error: userError } = await db.auth.admin.getUserById(userId)
  if (userError || !found?.user) return NextResponse.json({ error: 'Essa conta já não existe.' }, { status: 404 })

  const { error } = role
    ? await db.from('staff').upsert({ user_id: userId, role, updated_at: new Date().toISOString() })
    : await db.from('staff').delete().eq('user_id', userId)
  if (error) {
    console.error('Saving a backoffice role failed:', error)
    return NextResponse.json({ error: 'Não foi possível guardar. Tenta outra vez.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
