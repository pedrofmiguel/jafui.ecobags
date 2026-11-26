import { createClient } from '@/lib/supabase/server'
import { roleFor, type StaffRole } from '@/lib/staff'

/** The signed-in account and its backoffice role (lib/staff.ts); nulls when signed out or without a role. */
export async function getStaff(): Promise<{ userId: string | null; role: StaffRole | null }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { userId: null, role: null }
  return { userId: user.id, role: await roleFor(supabase) }
}

/** The backoffice role of whoever sent the request (reads the session cookie). */
export async function getStaffRole(): Promise<StaffRole | null> {
  return (await getStaff()).role
}

/** Whether the request comes from an admin account: orders, payments, Contas. */
export async function isAdmin(): Promise<boolean> {
  return (await getStaffRole()) === 'admin'
}
