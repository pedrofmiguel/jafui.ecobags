'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push('/admin')
      router.refresh()
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#C4B49C] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-1">Backoffice</p>
          <h1 className="text-2xl font-light tracking-[0.2em] uppercase text-ink">Jafui Admin</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 bg-[#EDE5D8] p-8">
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Email</Label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink h-10 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Password</Label>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink h-10 text-sm"
            />
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
      </div>
    </div>
  )
}
