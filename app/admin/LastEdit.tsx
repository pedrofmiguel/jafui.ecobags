import { createServiceClient } from '@/lib/supabase/service'

/**
 * "Última alteração: who, when" under a product's or a coleção's title,
 * from the edited_by / edited_at the database stamps on every save from the
 * backoffice (migrations/2026-11-25-staff-roles.sql). Nothing until then.
 */
export async function LastEdit({ by, at }: { by?: string | null; at?: string | null }) {
  if (!at) return null

  let who = 'uma conta que já não existe'
  if (by) {
    const { data } = await createServiceClient().auth.admin.getUserById(by)
    if (data?.user?.email) who = data.user.email
  }
  const when = new Date(at).toLocaleString('pt-PT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Lisbon',
  })

  return (
    <p className="text-[13px] text-gray-500">
      Última alteração: {who}, a {when}.
    </p>
  )
}
