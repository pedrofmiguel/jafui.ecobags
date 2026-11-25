import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Backoffice accounts (supabase/migrations/2026-11-25-staff-roles.sql).
 *   admin   everything.
 *   editor  products, coleções, tags, Localizações and Textos.
 * An account with no role cannot open the backoffice.
 *
 * The database enforces this (row-level security); what is here keeps the
 * backoffice itself in step: which pages open, which links show.
 */
export type StaffRole = 'admin' | 'editor'

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: 'Administrador',
  editor: 'Editor',
}

/** The sections an editor may open, besides the Painel. Everything else under /admin is for admins. */
const EDITOR_SECTIONS = ['/admin/products', '/admin/collections', '/admin/content', '/admin/tags', '/admin/stores']

export function canOpen(role: StaffRole, pathname: string): boolean {
  if (role === 'admin' || pathname === '/admin') return true
  return EDITOR_SECTIONS.some((section) => pathname === section || pathname.startsWith(`${section}/`))
}

/**
 * The role of the account signed in on this client, or null for none.
 * Before the staff-roles migration has run there are no roles, and every
 * account is an admin, as every account was before.
 */
export async function roleFor(supabase: SupabaseClient): Promise<StaffRole | null> {
  const { data, error } = await supabase.rpc('staff_role')
  if (error) {
    // Only "there is no such function" (the API's own code, or Postgres's):
    // any other failure denies, never grants.
    if (error.code === 'PGRST202' || error.code === '42883') return 'admin'
    console.error('Reading the backoffice role failed:', error)
    return null
  }
  return data === 'admin' || data === 'editor' ? data : null
}
