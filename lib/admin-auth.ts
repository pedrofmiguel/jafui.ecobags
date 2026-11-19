import { createClient } from '@/lib/supabase/server'

/** Whether the request comes from the signed-in backoffice (reads the session cookie). */
export async function isAdmin(): Promise<boolean> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return !!user
}
