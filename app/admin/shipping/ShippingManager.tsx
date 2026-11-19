'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { X, Plus } from 'lucide-react'
import { rateForWeight, formatWeight } from '@/lib/shipping'
import type { ProductCategory, ShippingRate } from '@/types'

import { adminInput as inputClass, adminLabel as labelClass } from '../adminStyles'
import { formatPrice } from '@/lib/format'

interface Props {
  initialCategories: ProductCategory[]
  initialRates: ShippingRate[]
  initialPackagingWeight: number
}

export function ShippingManager({
  initialCategories,
  initialRates,
  initialPackagingWeight,
}: Props) {
  const [categories, setCategories] = useState(initialCategories)
  const [rates, setRates] = useState(initialRates)
  const [packaging, setPackaging] = useState(String(initialPackagingWeight))
  const [savedPackaging, setSavedPackaging] = useState(String(initialPackagingWeight))

  // Draft edits keyed by row id — a row shows "Guardar" only when it differs.
  const [catDrafts, setCatDrafts] = useState<Record<string, { name: string; weight_g: string }>>({})
  const [rateDrafts, setRateDrafts] = useState<Record<string, { max_weight_g: string; price: string }>>({})

  const [newCatName, setNewCatName] = useState('')
  const [newCatWeight, setNewCatWeight] = useState('')
  const [newRateWeight, setNewRateWeight] = useState('')
  const [newRatePrice, setNewRatePrice] = useState('')

  const [simWeight, setSimWeight] = useState('')

  function catDraft(c: ProductCategory) {
    return catDrafts[c.id] ?? { name: c.name, weight_g: String(c.weight_g) }
  }

  function rateDraft(r: ShippingRate) {
    return rateDrafts[r.id] ?? { max_weight_g: String(r.max_weight_g), price: Number(r.price).toFixed(2) }
  }

  function catDirty(c: ProductCategory) {
    const d = catDraft(c)
    return d.name !== c.name || d.weight_g !== String(c.weight_g)
  }

  function rateDirty(r: ShippingRate) {
    const d = rateDraft(r)
    return d.max_weight_g !== String(r.max_weight_g) || d.price !== Number(r.price).toFixed(2)
  }

  // ── Categories ──────────────────────────────────────────

  async function saveCategory(c: ProductCategory) {
    const d = catDraft(c)
    const weight = parseInt(d.weight_g, 10)
    if (!d.name.trim()) return toast.error('O nome não pode ficar vazio.')
    if (!Number.isFinite(weight) || weight <= 0) return toast.error('Peso inválido.')

    const supabase = createClient()
    const { error } = await supabase
      .from('product_categories')
      .update({ name: d.name.trim(), weight_g: weight })
      .eq('id', c.id)

    if (error) return toast.error(error.message)

    setCategories((prev) =>
      prev.map((x) => (x.id === c.id ? { ...x, name: d.name.trim(), weight_g: weight } : x))
    )
    setCatDrafts((prev) => {
      const next = { ...prev }
      delete next[c.id]
      return next
    })
    toast.success('Tipo de produto atualizado')
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault()
    const weight = parseInt(newCatWeight, 10)
    if (!newCatName.trim()) return toast.error('Indica um nome.')
    if (!Number.isFinite(weight) || weight <= 0) return toast.error('Indica um peso válido em gramas.')

    const supabase = createClient()
    const maxOrder = categories.reduce((m, c) => Math.max(m, c.sort_order), 0)
    const { data, error } = await supabase
      .from('product_categories')
      .insert({ name: newCatName.trim(), weight_g: weight, sort_order: maxOrder + 1 })
      .select()
      .single()

    if (error) return toast.error(error.message)

    setCategories((prev) => [...prev, data as ProductCategory])
    setNewCatName('')
    setNewCatWeight('')
    toast.success('Tipo de produto adicionado')
  }

  async function deleteCategory(c: ProductCategory) {
    if (!confirm(`Eliminar "${c.name}"? Os produtos com este tipo ficam sem peso definido.`)) return

    const supabase = createClient()
    const { error } = await supabase.from('product_categories').delete().eq('id', c.id)
    if (error) return toast.error(error.message)

    setCategories((prev) => prev.filter((x) => x.id !== c.id))
    toast.success(`"${c.name}" eliminado`)
  }

  // ── Rates ───────────────────────────────────────────────

  async function saveRate(r: ShippingRate) {
    const d = rateDraft(r)
    const weight = parseInt(d.max_weight_g, 10)
    const price = parseFloat(d.price)
    if (!Number.isFinite(weight) || weight <= 0) return toast.error('Peso inválido.')
    if (!Number.isFinite(price) || price < 0) return toast.error('Preço inválido.')

    const supabase = createClient()
    const { error } = await supabase
      .from('shipping_rates')
      .update({ max_weight_g: weight, price })
      .eq('id', r.id)

    if (error) return toast.error(error.message)

    setRates((prev) =>
      prev
        .map((x) => (x.id === r.id ? { ...x, max_weight_g: weight, price } : x))
        .sort((a, b) => a.max_weight_g - b.max_weight_g)
    )
    setRateDrafts((prev) => {
      const next = { ...prev }
      delete next[r.id]
      return next
    })
    toast.success('Tarifa atualizada')
  }

  async function addRate(e: React.FormEvent) {
    e.preventDefault()
    const weight = parseInt(newRateWeight, 10)
    const price = parseFloat(newRatePrice)
    if (!Number.isFinite(weight) || weight <= 0) return toast.error('Indica um peso válido em gramas.')
    if (!Number.isFinite(price) || price < 0) return toast.error('Indica um preço válido.')

    const supabase = createClient()
    const { data, error } = await supabase
      .from('shipping_rates')
      .insert({ max_weight_g: weight, price, sort_order: weight })
      .select()
      .single()

    if (error) return toast.error(error.message)

    setRates((prev) => [...prev, data as ShippingRate].sort((a, b) => a.max_weight_g - b.max_weight_g))
    setNewRateWeight('')
    setNewRatePrice('')
    toast.success('Tarifa adicionada')
  }

  async function deleteRate(r: ShippingRate) {
    if (!confirm(`Eliminar a tarifa até ${formatWeight(r.max_weight_g)}?`)) return

    const supabase = createClient()
    const { error } = await supabase.from('shipping_rates').delete().eq('id', r.id)
    if (error) return toast.error(error.message)

    setRates((prev) => prev.filter((x) => x.id !== r.id))
    toast.success('Tarifa eliminada')
  }

  // ── Packaging ───────────────────────────────────────────

  async function savePackaging() {
    const weight = parseInt(packaging, 10)
    if (!Number.isFinite(weight) || weight < 0) return toast.error('Peso inválido.')

    const supabase = createClient()
    const { error } = await supabase
      .from('site_settings')
      .update({ shipping_packaging_weight_g: weight, updated_at: new Date().toISOString() })
      .eq('id', 1)

    if (error) return toast.error(error.message)

    setSavedPackaging(String(weight))
    toast.success('Peso da embalagem guardado')
  }

  // ── Simulator ───────────────────────────────────────────

  const simGrams = parseInt(simWeight, 10)
  const simValid = Number.isFinite(simGrams) && simGrams > 0
  const simTotal = simValid ? simGrams + (parseInt(packaging, 10) || 0) : 0
  const simRate = simValid ? rateForWeight(simTotal, rates) : null

  return (
    <div className="max-w-3xl space-y-10">

      {/* ── Tipos de Produto ── */}
      <section className="space-y-4">
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Tipos de Produto</p>
          <p className="text-[13px] text-gray-600">
            O peso de cada tipo é usado para calcular automaticamente o custo de envio.
          </p>
        </div>

        <div className="border border-gray-200 rounded-sm overflow-hidden">
          <div className="grid grid-cols-[1fr_110px_auto] gap-3 px-4 py-2.5 bg-gray-50 border-b border-gray-200">
            <span className={labelClass}>Nome</span>
            <span className={labelClass}>Peso (g)</span>
            <span className="w-[104px]" />
          </div>

          {categories.length === 0 && (
            <p className="px-4 py-6 text-sm text-gray-600 text-center">
              Ainda não há tipos de produto.
            </p>
          )}

          {categories.map((c) => {
            const d = catDraft(c)
            const dirty = catDirty(c)
            return (
              <div
                key={c.id}
                className="grid grid-cols-[1fr_110px_auto] gap-3 px-4 py-2.5 border-b border-gray-100 last:border-0 items-center bg-white"
              >
                <Input
                  value={d.name}
                  onChange={(e) =>
                    setCatDrafts((prev) => ({ ...prev, [c.id]: { ...d, name: e.target.value } }))
                  }
                  className={`${inputClass} h-9`}
                />
                <Input
                  type="number"
                  min="1"
                  value={d.weight_g}
                  onChange={(e) =>
                    setCatDrafts((prev) => ({ ...prev, [c.id]: { ...d, weight_g: e.target.value } }))
                  }
                  className={`${inputClass} h-9`}
                />
                <div className="flex items-center gap-1 w-[104px] justify-end">
                  {dirty && (
                    <button
                      onClick={() => saveCategory(c)}
                      className="text-[11px] font-semibold tracking-wide uppercase bg-[#0D0D0D] text-white px-2.5 py-1.5 rounded-sm hover:bg-[#5C4030] transition-colors"
                    >
                      Guardar
                    </button>
                  )}
                  <button
                    onClick={() => deleteCategory(c)}
                    aria-label={`Eliminar ${c.name}`}
                    className="text-gray-500 hover:text-red-500 transition-colors p-1"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <form onSubmit={addCategory} className="flex flex-wrap items-end gap-2">
          <div className="space-y-1.5 flex-1 min-w-[180px]">
            <Label className={labelClass}>Novo tipo</Label>
            <Input
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="ex. Chapéu"
              className={`${inputClass} h-9`}
            />
          </div>
          <div className="space-y-1.5 w-28">
            <Label className={labelClass}>Peso (g)</Label>
            <Input
              type="number"
              min="1"
              value={newCatWeight}
              onChange={(e) => setNewCatWeight(e.target.value)}
              placeholder="150"
              className={`${inputClass} h-9`}
            />
          </div>
          <button
            type="submit"
            className="flex items-center gap-1.5 h-9 px-4 bg-[#0D0D0D] text-white text-[11px] font-semibold tracking-wide uppercase rounded-sm hover:bg-[#5C4030] transition-colors"
          >
            <Plus size={12} /> Adicionar
          </button>
        </form>
      </section>

      <Separator className="bg-gray-100" />

      {/* ── Tarifas de Envio ── */}
      <section className="space-y-4">
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Tarifas de Envio</p>
          <p className="text-[13px] text-gray-600">
            Cada tarifa cobre encomendas até esse peso. Usa-se sempre a tarifa mais barata
            que cobre o peso total.
          </p>
        </div>

        <div className="border border-gray-200 rounded-sm overflow-hidden">
          <div className="grid grid-cols-[1fr_130px_auto] gap-3 px-4 py-2.5 bg-gray-50 border-b border-gray-200">
            <span className={labelClass}>Peso até (g)</span>
            <span className={labelClass}>Preço (€)</span>
            <span className="w-[104px]" />
          </div>

          {rates.length === 0 && (
            <p className="px-4 py-6 text-sm text-gray-600 text-center">
              Sem tarifas configuradas — o envio terá de ser calculado manualmente.
            </p>
          )}

          {rates.map((r) => {
            const d = rateDraft(r)
            const dirty = rateDirty(r)
            return (
              <div
                key={r.id}
                className="grid grid-cols-[1fr_130px_auto] gap-3 px-4 py-2.5 border-b border-gray-100 last:border-0 items-center bg-white"
              >
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min="1"
                    value={d.max_weight_g}
                    onChange={(e) =>
                      setRateDrafts((prev) => ({ ...prev, [r.id]: { ...d, max_weight_g: e.target.value } }))
                    }
                    className={`${inputClass} h-9 w-32`}
                  />
                  <span className="text-[13px] text-gray-600 tabular-nums">
                    {formatWeight(parseInt(d.max_weight_g, 10) || 0)}
                  </span>
                </div>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={d.price}
                  onChange={(e) =>
                    setRateDrafts((prev) => ({ ...prev, [r.id]: { ...d, price: e.target.value } }))
                  }
                  className={`${inputClass} h-9`}
                />
                <div className="flex items-center gap-1 w-[104px] justify-end">
                  {dirty && (
                    <button
                      onClick={() => saveRate(r)}
                      className="text-[11px] font-semibold tracking-wide uppercase bg-[#0D0D0D] text-white px-2.5 py-1.5 rounded-sm hover:bg-[#5C4030] transition-colors"
                    >
                      Guardar
                    </button>
                  )}
                  <button
                    onClick={() => deleteRate(r)}
                    aria-label="Eliminar tarifa"
                    className="text-gray-500 hover:text-red-500 transition-colors p-1"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <form onSubmit={addRate} className="flex flex-wrap items-end gap-2">
          <div className="space-y-1.5 w-36">
            <Label className={labelClass}>Nova tarifa até (g)</Label>
            <Input
              type="number"
              min="1"
              value={newRateWeight}
              onChange={(e) => setNewRateWeight(e.target.value)}
              placeholder="2000"
              className={`${inputClass} h-9`}
            />
          </div>
          <div className="space-y-1.5 w-28">
            <Label className={labelClass}>Preço (€)</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={newRatePrice}
              onChange={(e) => setNewRatePrice(e.target.value)}
              placeholder="3.90"
              className={`${inputClass} h-9`}
            />
          </div>
          <button
            type="submit"
            className="flex items-center gap-1.5 h-9 px-4 bg-[#0D0D0D] text-white text-[11px] font-semibold tracking-wide uppercase rounded-sm hover:bg-[#5C4030] transition-colors"
          >
            <Plus size={12} /> Adicionar
          </button>
        </form>
      </section>

      <Separator className="bg-gray-100" />

      {/* ── Embalagem ── */}
      <section className="space-y-4">
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Peso da Embalagem</p>
          <p className="text-[13px] text-gray-600">
            Somado uma vez a cada encomenda (caixa, envelope, papel).
          </p>
        </div>
        <div className="flex items-end gap-2">
          <div className="space-y-1.5 w-28">
            <Label className={labelClass}>Peso (g)</Label>
            <Input
              type="number"
              min="0"
              value={packaging}
              onChange={(e) => setPackaging(e.target.value)}
              className={`${inputClass} h-9`}
            />
          </div>
          {packaging !== savedPackaging && (
            <Button
              onClick={savePackaging}
              className="bg-[#0D0D0D] text-white hover:bg-[#5C4030] tracking-widest uppercase text-[11px] font-medium rounded-sm h-9 px-4"
            >
              Guardar
            </Button>
          )}
        </div>
      </section>

      <Separator className="bg-gray-100" />

      {/* ── Simulador ── */}
      <section className="space-y-4">
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Simulador</p>
          <p className="text-[13px] text-gray-600">
            Experimenta um peso para ver que tarifa se aplica.
          </p>
        </div>

        <div className="p-5 bg-white border border-gray-200 rounded-sm space-y-4">
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1.5 w-36">
              <Label className={labelClass}>Peso dos artigos (g)</Label>
              <Input
                type="number"
                min="1"
                value={simWeight}
                onChange={(e) => setSimWeight(e.target.value)}
                placeholder="520"
                className={`${inputClass} h-9`}
              />
            </div>
            <div className="flex flex-wrap gap-1.5 pb-1">
              {categories.slice(0, 6).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    setSimWeight(String((parseInt(simWeight, 10) || 0) + c.weight_g))
                  }
                  className="text-[11px] tracking-wide border border-gray-200 text-gray-500 px-2 py-1 rounded-sm hover:border-[#0D0D0D] hover:text-[#0D0D0D] transition-colors"
                >
                  + {c.name}
                </button>
              ))}
              {simWeight && (
                <button
                  type="button"
                  onClick={() => setSimWeight('')}
                  className="text-[11px] tracking-wide text-gray-600 px-2 py-1 hover:text-red-500 transition-colors"
                >
                  Limpar
                </button>
              )}
            </div>
          </div>

          {simValid && (
            <div className="pt-3 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className={labelClass}>Peso total</p>
                <p className="text-sm text-[#0D0D0D] mt-1 tabular-nums">
                  {formatWeight(simTotal)}
                </p>
                <p className="text-[11px] text-gray-600">
                  artigos + {parseInt(packaging, 10) || 0}g embalagem
                </p>
              </div>
              <div>
                <p className={labelClass}>Tarifa aplicada</p>
                <p className="text-sm text-[#0D0D0D] mt-1">
                  {simRate ? `até ${formatWeight(simRate.max_weight_g)}` : 'Nenhuma'}
                </p>
              </div>
              <div>
                <p className={labelClass}>Custo de envio</p>
                {simRate ? (
                  <p className="text-lg font-bold text-[#0D0D0D] mt-0.5 tabular-nums">
                    {formatPrice(simRate.price)}
                  </p>
                ) : (
                  <p className="text-xs text-amber-700 mt-1 leading-snug">
                    Acima das tarifas — a calcular manualmente.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
