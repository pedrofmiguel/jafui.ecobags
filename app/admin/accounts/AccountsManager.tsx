'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { ROLE_LABELS, type StaffRole } from '@/lib/staff'

export interface Account {
  id: string
  email: string
  /** Last time the account signed in; null if it never has. */
  lastSignIn: string | null
  role: StaffRole | null
}

const NONE = 'none'

const when = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Lisbon' })

/** One account and the role it has; changed by picking another, saved at once. */
function AccountRow({ account, isMe }: { account: Account; isMe: boolean }) {
  const [role, setRole] = useState<StaffRole | null>(account.role)
  const [saving, setSaving] = useState(false)

  async function change(value: string) {
    const next = value === NONE ? null : (value as StaffRole)
    const previous = role
    setRole(next)
    setSaving(true)
    try {
      const res = await fetch('/api/admin/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: account.id, role: next }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? 'Não foi possível guardar.')
      toast.success(next ? `${account.email} passou a ${ROLE_LABELS[next]}.` : `${account.email} já não tem acesso.`)
    } catch (err) {
      setRole(previous)
      toast.error(err instanceof Error ? err.message : 'Não foi possível guardar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-gray-200 rounded-sm px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm text-[#0D0D0D] font-medium break-all">
          {account.email}
          {isMe && <span className="ml-2 text-[11px] font-normal text-gray-500">(a tua conta)</span>}
        </p>
        <p className="text-xs text-gray-500">
          {account.lastSignIn ? `Último acesso: ${when(account.lastSignIn)}` : 'Ainda não entrou'}
        </p>
      </div>
      <select
        value={role ?? NONE}
        onChange={(e) => change(e.target.value)}
        disabled={isMe || saving}
        aria-label={`Acesso de ${account.email}`}
        className={`h-9 rounded-sm border bg-white px-3 text-sm text-[#0D0D0D] disabled:opacity-60 ${
          role ? 'border-gray-300' : 'border-amber-300'
        }`}
      >
        <option value="admin">{ROLE_LABELS.admin}</option>
        <option value="editor">{ROLE_LABELS.editor}</option>
        <option value={NONE}>Sem acesso</option>
      </select>
    </div>
  )
}

export function AccountsManager({ accounts, currentUserId }: { accounts: Account[]; currentUserId: string }) {
  return (
    <div className="space-y-2">
      {accounts.map((account) => (
        <AccountRow key={account.id} account={account} isMe={account.id === currentUserId} />
      ))}
      <p className="text-xs text-gray-500 pt-1">
        Não podes mudar a tua própria conta: assim fica sempre pelo menos um administrador.
      </p>
    </div>
  )
}
