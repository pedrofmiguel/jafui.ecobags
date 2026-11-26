import { redirect } from 'next/navigation'
import { getStaff } from '@/lib/admin-auth'
import { createServiceClient } from '@/lib/supabase/service'
import type { StaffRole } from '@/lib/staff'
import { AccountsManager, type Account } from './AccountsManager'

const ORDER: Record<string, number> = { admin: 0, editor: 1, none: 2 }

/** Contas: who may open the backoffice, and what each may do. Admins only. */
export default async function AccountsPage() {
  const { userId, role } = await getStaff()
  // The proxy already keeps editors out; this keeps the page safe on its own.
  if (role !== 'admin' || !userId) redirect('/admin')

  const db = createServiceClient()
  const [{ data: list, error: listError }, { data: staff, error: staffError }] = await Promise.all([
    db.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    db.from('staff').select('user_id, role'),
  ])

  const header = (
    <>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-1">Contas</h1>
      <p className="text-sm text-gray-600 mb-6 max-w-2xl">
        Quem pode entrar no backoffice e o que pode fazer. As contas criam-se no Supabase (Authentication →
        Users); aqui escolhes o acesso de cada uma.
      </p>
    </>
  )

  if (staffError || listError) {
    console.error('Contas failed to load:', staffError ?? listError)
    return (
      <div>
        {header}
        <p className="p-4 max-w-2xl bg-amber-50 border border-amber-200 rounded-sm text-[13px] text-amber-800">
          {staffError
            ? 'Falta correr a migração supabase/migrations/2026-11-25-staff-roles.sql na base de dados. Até lá, todas as contas entram como administrador.'
            : 'Não foi possível ler as contas. Tenta outra vez daqui a pouco.'}
        </p>
      </div>
    )
  }

  const roles = new Map((staff ?? []).map((s) => [s.user_id as string, s.role as StaffRole]))
  const accounts: Account[] = list.users
    .map((u) => ({
      id: u.id,
      email: u.email ?? u.phone ?? u.id,
      lastSignIn: u.last_sign_in_at ?? null,
      role: roles.get(u.id) ?? null,
    }))
    .sort((a, b) => ORDER[a.role ?? 'none'] - ORDER[b.role ?? 'none'] || a.email.localeCompare(b.email))

  return (
    <div className="max-w-2xl">
      {header}
      <dl className="mb-8 grid gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-[auto_1fr]">
        <dt className="font-semibold text-[#0D0D0D]">Administrador</dt>
        <dd className="text-gray-600">Tudo: encomendas, descontos, envios, definições e contas.</dd>
        <dt className="font-semibold text-[#0D0D0D]">Editor</dt>
        <dd className="text-gray-600">Produtos, coleções, tags, localizações e todos os textos.</dd>
        <dt className="font-semibold text-[#0D0D0D]">Sem acesso</dt>
        <dd className="text-gray-600">Não consegue entrar. É assim que cada conta nova começa.</dd>
      </dl>
      <AccountsManager accounts={accounts} currentUserId={userId} />
    </div>
  )
}
