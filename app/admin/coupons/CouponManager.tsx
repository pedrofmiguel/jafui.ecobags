'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { X, Plus } from 'lucide-react'
import { formatDiscount, normalizeCode } from '@/lib/coupons'
import type { Coupon, DiscountType } from '@/types'

import { adminInput as inputClass, adminLabel as labelClass } from '../adminStyles'
import { formatPrice } from '@/lib/format'

function isExpired(c: Coupon) {
  return c.expires_at != null && new Date(c.expires_at) < new Date()
}

function isExhausted(c: Coupon) {
  return c.max_uses != null && c.used_count >= c.max_uses
}

export function CouponManager({ initialCoupons }: { initialCoupons: Coupon[] }) {
  const [coupons, setCoupons] = useState(initialCoupons)
  const [saving, setSaving] = useState(false)

  const [code, setCode] = useState('')
  const [type, setType] = useState<DiscountType>('percent')
  const [value, setValue] = useState('')
  const [minTotal, setMinTotal] = useState('')
  const [maxUses, setMaxUses] = useState('')
  const [expiresAt, setExpiresAt] = useState('')

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const normalized = normalizeCode(code)
    const numValue = parseFloat(value)

    if (!normalized) return toast.error('Indica um código.')
    if (!Number.isFinite(numValue) || numValue <= 0) return toast.error('Indica um valor válido.')
    if (type === 'percent' && numValue > 100) return toast.error('A percentagem não pode exceder 100%.')

    setSaving(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('coupons')
      .insert({
        code: normalized,
        discount_type: type,
        discount_value: numValue,
        min_order_total: parseFloat(minTotal) || 0,
        max_uses: maxUses.trim() ? parseInt(maxUses, 10) : null,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        is_active: true,
      })
      .select()
      .single()

    setSaving(false)

    if (error) {
      toast.error(
        error.code === '23505' ? `O cupão "${normalized}" já existe.` : error.message
      )
      return
    }

    setCoupons((prev) => [data as Coupon, ...prev])
    setCode(''); setValue(''); setMinTotal(''); setMaxUses(''); setExpiresAt('')
    toast.success(`Cupão ${normalized} criado`)
  }

  async function toggleActive(c: Coupon) {
    const supabase = createClient()
    const { error } = await supabase
      .from('coupons')
      .update({ is_active: !c.is_active })
      .eq('id', c.id)

    if (error) return toast.error(error.message)

    setCoupons((prev) =>
      prev.map((x) => (x.id === c.id ? { ...x, is_active: !x.is_active } : x))
    )
    toast.success(c.is_active ? `${c.code} desativado` : `${c.code} ativado`)
  }

  async function handleDelete(c: Coupon) {
    if (!confirm(`Eliminar o cupão "${c.code}"? Encomendas antigas mantêm o desconto já aplicado.`)) return

    const supabase = createClient()
    const { error } = await supabase.from('coupons').delete().eq('id', c.id)
    if (error) return toast.error(error.message)

    setCoupons((prev) => prev.filter((x) => x.id !== c.id))
    toast.success(`${c.code} eliminado`)
  }

  return (
    <div className="max-w-3xl space-y-8">

      {/* Create */}
      <form onSubmit={handleCreate} className="p-5 bg-white border border-gray-200 rounded-sm space-y-4">
        <p className="text-sm font-semibold text-[#0D0D0D]">Novo cupão</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label className={labelClass}>Código *</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="VERAO10"
              className={`${inputClass} h-9 uppercase tracking-wider`}
            />
          </div>

          <div className="space-y-1.5">
            <Label className={labelClass}>Tipo</Label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as DiscountType)}
              className="w-full h-9 px-2 text-sm bg-white border border-gray-300 text-[#0D0D0D] rounded-sm"
            >
              <option value="percent">Percentagem (%)</option>
              <option value="fixed">Valor fixo (€)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label className={labelClass}>{type === 'percent' ? 'Desconto (%) *' : 'Desconto (€) *'}</Label>
            <Input
              type="number"
              min="0"
              step={type === 'percent' ? '1' : '0.01'}
              max={type === 'percent' ? '100' : undefined}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={type === 'percent' ? '10' : '5.00'}
              className={`${inputClass} h-9`}
            />
          </div>

          <div className="space-y-1.5">
            <Label className={labelClass}>Mínimo (€)</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={minTotal}
              onChange={(e) => setMinTotal(e.target.value)}
              placeholder="0.00"
              className={`${inputClass} h-9`}
            />
          </div>

          <div className="space-y-1.5">
            <Label className={labelClass}>Máx. usos</Label>
            <Input
              type="number"
              min="1"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="ilimitado"
              className={`${inputClass} h-9`}
            />
          </div>

          <div className="space-y-1.5">
            <Label className={labelClass}>Expira em</Label>
            <Input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className={`${inputClass} h-9`}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-1.5 h-9 px-4 bg-[#0D0D0D] text-white text-[11px] font-semibold tracking-wide uppercase rounded-sm hover:bg-[#5C4030] transition-colors disabled:opacity-40"
        >
          <Plus size={12} /> {saving ? 'A criar...' : 'Criar Cupão'}
        </button>
      </form>

      {/* List */}
      {coupons.length === 0 ? (
        <p className="text-sm text-gray-600">Ainda não há cupões.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {coupons.map((c) => {
            const expired = isExpired(c)
            const exhausted = isExhausted(c)
            const usable = c.is_active && !expired && !exhausted

            return (
              <div
                key={c.id}
                className={`p-4 border rounded-sm bg-white transition-colors ${
                  usable ? 'border-gray-200' : 'border-gray-200 bg-gray-50'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`font-mono text-sm font-bold tracking-wider ${
                          usable ? 'text-[#0D0D0D]' : 'text-gray-600 line-through'
                        }`}
                      >
                        {c.code}
                      </span>
                      <span className="text-xs font-semibold text-[#5C4030]">
                        {formatDiscount(c)}
                      </span>
                      {!c.is_active && (
                        <span className="text-[11px] font-semibold tracking-wide uppercase bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-sm">
                          Inativo
                        </span>
                      )}
                      {expired && (
                        <span className="text-[11px] font-semibold tracking-wide uppercase bg-red-50 text-red-600 border border-red-200 px-1.5 py-0.5 rounded-sm">
                          Expirado
                        </span>
                      )}
                      {exhausted && (
                        <span className="text-[11px] font-semibold tracking-wide uppercase bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-sm">
                          Esgotado
                        </span>
                      )}
                    </div>

                    <p className="text-[13px] text-gray-600 mt-1.5">
                      {Number(c.min_order_total) > 0 && `Mínimo ${formatPrice(c.min_order_total)} · `}
                      Usado {c.used_count}
                      {c.max_uses != null ? ` de ${c.max_uses}` : ' vezes'}
                      {c.expires_at &&
                        ` · Expira ${new Date(c.expires_at).toLocaleDateString('pt-PT')}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => toggleActive(c)}
                      className="text-[11px] font-semibold tracking-wide uppercase border border-gray-200 text-gray-500 px-3 py-1.5 rounded-sm hover:border-[#0D0D0D] hover:text-[#0D0D0D] transition-colors"
                    >
                      {c.is_active ? 'Desativar' : 'Ativar'}
                    </button>
                    <button
                      onClick={() => handleDelete(c)}
                      aria-label={`Eliminar ${c.code}`}
                      className="text-gray-500 hover:text-red-500 transition-colors p-1"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
