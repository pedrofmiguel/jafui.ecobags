'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const NO_ACCESS = 'Esta conta ainda não tem acesso ao backoffice. Pede a um administrador que ta dê, em Contas.'

/** The address does not change while this page is open. */
const subscribeNever = () => () => {}

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Sent back here because the account has no backoffice role yet (proxy.ts):
  // said so, and signed out, so another account can sign in.
  const noAccess = useSyncExternalStore(
    subscribeNever,
    () => new URLSearchParams(window.location.search).get('acesso') === 'sem',
    () => false
  )
  useEffect(() => {
    if (noAccess) createClient().auth.signOut()
  }, [noAccess])
  const message = error || (noAccess ? NO_ACCESS : '')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    // Confirm the session cookie is readable before navigating — a client-side
    // push can otherwise reach the auth guard before the cookie is attached,
    // which bounces us straight back to this page.
    await supabase.auth.getSession()

    // Hard navigation: guarantees the request carries the new cookies and
    // skips Next's client router cache.
    window.location.assign('/admin')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0D0D0D] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-[11px] tracking-[0.4em] uppercase text-white/60 mb-1">Backoffice</p>
          <h1 className="text-2xl font-light tracking-[0.2em] uppercase text-white">Jafui Admin</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 bg-white p-8 rounded-sm">
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold uppercase tracking-wide text-gray-600">Email</Label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-sm bg-white border-gray-300 focus:border-[#0D0D0D] text-[#0D0D0D] h-10 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold uppercase tracking-wide text-gray-600">Password</Label>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-sm bg-white border-gray-300 focus:border-[#0D0D0D] text-[#0D0D0D] h-10 text-sm"
            />
          </div>
          {message && <p className="text-xs text-red-600">{message}</p>}
          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0D0D0D] text-white hover:bg-gray-800 tracking-widest uppercase text-xs font-medium rounded-sm h-11"
          >
            {loading ? 'A entrar...' : 'Entrar'}
          </Button>
        </form>
      </div>
    </div>
  )
}
