'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { foldLegacyText, mergeOwnedCopy, normaliseCopy } from '@/lib/copy'
import { todayInPortugal, type MarketDay } from '@/lib/market-days'

const field = 'h-9 w-full rounded-sm border border-gray-300 bg-white px-2.5 text-sm text-[#0D0D0D] focus:border-[#0D0D0D] outline-none'
const label = 'block text-[11px] text-gray-600 mb-1'

const blank = (): MarketDay => ({ id: crypto.randomUUID(), name: '', date: '', hours: '', place: '', link: '' })

/**
 * The markets a customer can collect an order at, chosen in the checkout
 * under "Entrega em mãos" (client, 9 Dec 2026). One row per market or fair:
 * its name, its day (and last day, for a fair over several), its hours,
 * where it is and a link. A market drops out of the checkout once its last
 * day has passed; with none to come, the checkout says she will be in touch,
 * as before.
 *
 * Saved on its own, beside the month's image but never with it, onto the
 * copy as it is saved now so nothing Textos saved meanwhile is lost.
 */
export function MarketDays({ initial }: { initial: MarketDay[] }) {
  const [days, setDays] = useState<MarketDay[]>(initial)
  const [saved, setSaved] = useState(JSON.stringify(initial))
  const [busy, setBusy] = useState(false)
  const today = todayInPortugal()
  const dirty = JSON.stringify(days) !== saved

  const update = (id: string, patch: Partial<MarketDay>) =>
    setDays((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)))

  async function save() {
    // Trimmed, and an optional field left blank is left out.
    const kept = days
      .map(({ id, name, date, until, hours, place, link }) => {
        const out: MarketDay = { id, name: name.trim(), date }
        if (until) out.until = until
        if (hours?.trim()) out.hours = hours.trim()
        if (place?.trim()) out.place = place.trim()
        if (link?.trim()) out.link = link.trim()
        return out
      })
      .filter((d) => d.name || d.date)
    const missing = kept.find((d) => !d.name || !d.date)
    if (missing) {
      toast.error('Cada mercado precisa de um nome e de um dia.')
      return
    }
    if (kept.some((d) => d.until && d.until < d.date)) {
      toast.error('O último dia não pode ser antes do primeiro.')
      return
    }
    if (kept.some((d) => d.link && !/^https?:\/\//i.test(d.link))) {
      toast.error('Os links têm de começar por https://')
      return
    }
    const sorted = [...kept].sort((a, b) => a.date.localeCompare(b.date))
    setBusy(true)
    const supabase = createClient()
    const { data: latest, error: readError } = await supabase.from('site_settings').select('copy').eq('id', 1).single()
    if (readError) {
      toast.error(`Erro ao guardar: ${readError.message}`)
      setBusy(false)
      return
    }
    const copy = mergeOwnedCopy(
      foldLegacyText(normaliseCopy(latest?.copy)),
      { pt: { marketDays: sorted } },
      { text: [], marketDays: true }
    )
    const { error } = await supabase.from('site_settings').update({ copy, updated_at: new Date().toISOString() }).eq('id', 1)
    setBusy(false)
    if (error) {
      toast.error(`Erro ao guardar: ${error.message}`)
      return
    }
    setDays(sorted)
    setSaved(JSON.stringify(sorted))
    toast.success('Mercados guardados!', { description: 'Já aparecem no checkout, na entrega em mãos.' })
  }

  return (
    <section className="mb-10 bg-white border border-gray-200 rounded-sm p-5 space-y-4">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-[#0D0D0D]">Mercados para entrega em mãos</h2>
        <p className="text-[13px] text-gray-600 leading-relaxed">
          Quem escolhe «Entrega em mãos» no checkout escolhe um destes mercados para levantar a encomenda, e o
          mercado escolhido aparece na encomenda e nos emails. Um mercado sai do checkout depois do último dia.
          Sem mercados por vir, o checkout diz que entras em contacto, como antes. Para uma feira de vários dias,
          preenche o último dia.
        </p>
      </div>

      {days.length === 0 && <p className="text-sm text-gray-600 py-2">Ainda sem mercados.</p>}

      <div className="space-y-3">
        {days.map((d) => {
          const past = (d.until || d.date) !== '' && (d.until || d.date) < today
          return (
            <div key={d.id} className={`border border-gray-200 rounded-sm p-3 ${past ? 'bg-gray-50 opacity-70' : ''}`}>
              <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-end">
                <label className="block">
                  <span className={label}>Nome</span>
                  <input value={d.name} onChange={(e) => update(d.id, { name: e.target.value })} placeholder="ex. Mercado da Alegria" className={field} />
                </label>
                <label className="block">
                  <span className={label}>Dia</span>
                  <input type="date" value={d.date} onChange={(e) => update(d.id, { date: e.target.value })} className={field} />
                </label>
                <label className="block">
                  <span className={label}>Último dia (opcional)</span>
                  <input type="date" value={d.until ?? ''} min={d.date || undefined} onChange={(e) => update(d.id, { until: e.target.value || undefined })} className={field} />
                </label>
                <label className="block">
                  <span className={label}>Horário (opcional)</span>
                  <input value={d.hours ?? ''} onChange={(e) => update(d.id, { hours: e.target.value })} placeholder="ex. 10h às 18h" className={field} />
                </label>
                <button
                  type="button"
                  onClick={() => setDays((prev) => prev.filter((x) => x.id !== d.id))}
                  aria-label={`Tirar ${d.name || 'este mercado'}`}
                  className="h-9 w-9 grid place-items-center text-gray-500 hover:text-red-600 transition-colors justify-self-end"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={label}>Onde (opcional)</span>
                  <input value={d.place ?? ''} onChange={(e) => update(d.id, { place: e.target.value })} placeholder="ex. Praça da Alegria, Porto" className={field} />
                </label>
                <label className="block">
                  <span className={label}>Link (opcional)</span>
                  <input value={d.link ?? ''} onChange={(e) => update(d.id, { link: e.target.value })} placeholder="https://…" className={field} />
                </label>
              </div>
              {past && <p className="mt-2 text-[12px] text-gray-600">Já passou: não aparece no checkout.</p>}
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setDays((prev) => [...prev, blank()])}
          className="inline-flex items-center gap-2 h-9 px-4 border border-gray-300 rounded-sm text-[12px] font-semibold uppercase tracking-wide text-[#0D0D0D] hover:border-[#0D0D0D] transition-colors"
        >
          <Plus size={13} aria-hidden /> Adicionar mercado
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!dirty || busy}
          className="inline-flex items-center h-9 px-5 bg-[#0D0D0D] text-white rounded-sm text-[12px] font-semibold uppercase tracking-wide hover:bg-[#5C4030] transition-colors disabled:opacity-30"
        >
          {busy ? 'A guardar...' : 'Guardar mercados'}
        </button>
      </div>
    </section>
  )
}
