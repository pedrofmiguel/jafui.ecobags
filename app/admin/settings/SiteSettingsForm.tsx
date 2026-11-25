'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { foldLegacyText, mergeOwnedCopy, normaliseCopy, type LocalisedCopy } from '@/lib/copy'
import { LOCALES, dictionaries, type Locale } from '@/lib/i18n/dictionaries'
import { adminInput as inputClass, adminLabel as labelClass } from '../adminStyles'

type SiteMode = 'active' | 'paused' | 'coming_soon'

interface Settings {
  is_paused: boolean
  site_mode?: SiteMode
  pause_title: string
  pause_message: string
  copy?: unknown
}

const PRESETS = [
  {
    label: 'No mercado',
    title: 'Estamos no mercado hoje!',
    message: 'Estamos a vender pessoalmente neste momento e a loja online está temporariamente pausada. Segue-nos no Instagram para actualizações em directo — voltamos brevemente.',
  },
  {
    label: 'Manutenção',
    title: 'Em manutenção',
    message: 'Estamos a fazer algumas melhorias na loja. Tudo voltará em breve — obrigado pela paciência!',
  },
  {
    label: 'De férias',
    title: 'Estamos em pausa',
    message: 'A loja está de férias por uns dias. Voltamos em breve com peças novas e muita energia. Até já!',
  },
]

const MODES: Array<{ value: SiteMode; label: string; desc: string }> = [
  { value: 'active', label: 'Loja aberta', desc: 'O site está visível e a aceitar encomendas.' },
  { value: 'paused', label: 'Pausada', desc: 'Os visitantes veem a mensagem de pausa, mais abaixo.' },
  { value: 'coming_soon', label: 'Em breve', desc: 'Ecrã preto com o logótipo, o texto «Em breve», mais abaixo, e as redes sociais. Esconde a loja por completo.' },
]

/**
 * The «Em breve» screen's texts. They are interface texts like any other,
 * saved in the copy (the same ones as Textos → Em Breve e pausa), so they
 * can be written in both languages; here they sit beside the switch that
 * shows them, which is where she looks for them.
 */
const COMING_SOON_FIELDS = [
  { key: 'comingSoon.title', label: 'Título' },
  { key: 'comingSoon.body', label: 'Primeira frase' },
  { key: 'comingSoon.bodySecond', label: 'Segunda frase' },
] as const
type ComingSoonKey = (typeof COMING_SOON_FIELDS)[number]['key']

const LANGUAGE: Record<Locale, string> = { pt: 'Português', en: 'Inglês' }

/** The built-in text, shown when she has written none. */
function original(key: ComingSoonKey, locale: Locale): string {
  const leaf = key.split('.')[1] as keyof (typeof dictionaries)['pt']['comingSoon']
  return dictionaries[locale].comingSoon[leaf]
}

type ComingSoonTexts = Record<Locale, Record<ComingSoonKey, string>>

function savedComingSoon(raw: unknown): ComingSoonTexts {
  const copy = foldLegacyText(normaliseCopy(raw))
  const out = {} as ComingSoonTexts
  for (const l of LOCALES) {
    out[l] = {} as Record<ComingSoonKey, string>
    for (const f of COMING_SOON_FIELDS) out[l][f.key] = copy[l]?.text?.[f.key] ?? ''
  }
  return out
}

export function SiteSettingsForm({ settings }: { settings: Settings | null }) {
  // Falls back to the legacy boolean for rows saved before site_mode existed.
  const [mode, setMode] = useState<SiteMode>(
    settings?.site_mode ?? (settings?.is_paused ? 'paused' : 'active')
  )
  const [title, setTitle] = useState(settings?.pause_title ?? 'Voltamos em breve')
  const [message, setMessage] = useState(settings?.pause_message ?? '')
  const [soon, setSoon] = useState<ComingSoonTexts>(() => savedComingSoon(settings?.copy))
  const [loading, setLoading] = useState(false)
  const [dirty, setDirty] = useState(false)

  // Leaving with unsaved changes asks first.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function changed<T>(set: (value: T) => void) {
    return (value: T) => {
      set(value)
      setDirty(true)
    }
  }

  function applyPreset(preset: (typeof PRESETS)[number]) {
    setTitle(preset.title)
    setMessage(preset.message)
    setDirty(true)
  }

  function setSoonText(locale: Locale, key: ComingSoonKey, value: string) {
    setSoon((prev) => ({ ...prev, [locale]: { ...prev[locale], [key]: value } }))
    setDirty(true)
  }

  async function handleSave() {
    setLoading(true)
    const supabase = createClient()

    // The «Em breve» texts go into the copy as it is saved now, so whatever
    // Textos saved meanwhile is kept (mergeOwnedCopy).
    const { data: latest, error: readError } = await supabase.from('site_settings').select('copy').eq('id', 1).single()
    if (readError) {
      setLoading(false)
      console.error('Copy read before save failed:', readError)
      toast.error(`Erro ao guardar: ${readError.message}`)
      return
    }
    const edited: LocalisedCopy = {}
    for (const l of LOCALES) edited[l] = { text: { ...soon[l] } }
    const copy = mergeOwnedCopy(foldLegacyText(normaliseCopy(latest?.copy)), edited, {
      text: COMING_SOON_FIELDS.map((f) => f.key),
    })

    const { error } = await supabase
      .from('site_settings')
      .update({
        site_mode: mode,
        // Kept in sync so anything still reading the old flag stays correct.
        is_paused: mode === 'paused',
        pause_title: title,
        pause_message: message,
        copy,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)

    if (error) {
      console.error('Settings save failed:', error)
      toast.error(`Erro ao guardar: ${error.message}`)
    } else {
      setDirty(false)
      toast.success('Guardado!', { description: 'As definições foram atualizadas.' })
    }
    setLoading(false)
  }

  const saveButton = (
    <Button
      onClick={handleSave}
      disabled={loading}
      className="bg-[#0D0D0D] text-white hover:bg-gray-800 tracking-widest uppercase text-xs font-medium rounded-sm h-10 px-8"
    >
      {loading ? 'A guardar...' : 'Guardar Definições'}
    </Button>
  )

  const pauseSection = (
    <ScreenSection
      key="paused"
      title="Ecrã de pausa"
      live={mode === 'paused'}
      when="Aparece quando o site está «Pausada»."
    >
      <div className="space-y-1.5">
        <Label className={labelClass}>Predefinições rápidas</Label>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p)}
              className="px-3 py-1.5 text-[11px] font-semibold tracking-wide uppercase border border-gray-200 text-gray-600 hover:border-[#0D0D0D] hover:text-[#0D0D0D] transition-colors rounded-sm"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className={labelClass}>Título</Label>
        <Input value={title} onChange={(e) => changed(setTitle)(e.target.value)} className={`${inputClass} h-10`} />
      </div>

      <div className="space-y-1.5">
        <Label className={labelClass}>
          Mensagem <span className="font-normal text-gray-600">(opcional)</span>
        </Label>
        <Textarea
          value={message}
          onChange={(e) => changed(setMessage)(e.target.value)}
          rows={3}
          className={`${inputClass} resize-none`}
        />
      </div>

      {(title || message) && (
        <div className="p-4 bg-[#C4B49C] rounded-sm space-y-1.5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5C4F3D]">Pré-visualização</p>
          <p className="text-sm font-semibold text-[#0D0D0D] uppercase tracking-wide">{title}</p>
          {message && <p className="text-xs text-[#5C4F3D] leading-relaxed">{message}</p>}
        </div>
      )}
    </ScreenSection>
  )

  const soonSection = (
    <ScreenSection
      key="coming_soon"
      title="Ecrã «Em breve»"
      live={mode === 'coming_soon'}
      when="Aparece quando o site está «Em breve». Uma caixa vazia mostra o texto original, que está por baixo dela."
    >
      {COMING_SOON_FIELDS.map((f) => (
        <div key={f.key} className="space-y-1.5">
          <Label className={labelClass}>{f.label}</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {LOCALES.map((l) => (
              <div key={l} className="space-y-1">
                <Input
                  value={soon[l][f.key]}
                  onChange={(e) => setSoonText(l, f.key, e.target.value)}
                  placeholder={original(f.key, l)}
                  aria-label={`${f.label}, ${LANGUAGE[l]}`}
                  className={`${inputClass} h-10`}
                />
                <p className="text-xs text-gray-500">
                  {LANGUAGE[l]} · original: {original(f.key, l)}
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="p-5 bg-[#0D0D0D] rounded-sm text-center space-y-2">
        <p className="text-[11px] font-semibold tracking-wide uppercase text-[#D4C4A8]/60">Pré-visualização (português)</p>
        <p className="text-base font-light tracking-[0.3em] uppercase text-[#F0E8D8]">
          {soon.pt['comingSoon.title'] || original('comingSoon.title', 'pt')}
        </p>
        <p className="text-xs tracking-[0.1em] text-[#D4C4A8]/70 leading-relaxed">
          {soon.pt['comingSoon.body'] || original('comingSoon.body', 'pt')}
          <br />
          {soon.pt['comingSoon.bodySecond'] || original('comingSoon.bodySecond', 'pt')}
        </p>
      </div>
    </ScreenSection>
  )

  return (
    <div className="max-w-2xl space-y-8">
      {/* Save, pinned at the top so it is always in reach on a long page */}
      <div className="sticky top-0 z-20 -mt-2 bg-[#F4F4F4] py-3 border-b border-gray-200 flex items-center justify-end gap-3">
        {dirty && <span className="text-[13px] text-amber-700">Alterações por guardar</span>}
        {saveButton}
      </div>

      {/* Site mode */}
      <div className="space-y-3">
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Estado do Site</p>
          <p className="text-[13px] text-gray-600">
            Só pode estar um estado ativo de cada vez. O backoffice fica sempre acessível.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {MODES.map((m) => {
            const active = mode === m.value
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => changed(setMode)(m.value)}
                aria-pressed={active}
                className={`p-4 text-left border-2 rounded-sm transition-colors ${
                  active
                    ? m.value === 'active'
                      ? 'border-green-500 bg-green-50'
                      : m.value === 'paused'
                      ? 'border-amber-400 bg-amber-50'
                      : 'border-[#0D0D0D] bg-[#0D0D0D]'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      active
                        ? m.value === 'active'
                          ? 'bg-green-500'
                          : m.value === 'paused'
                          ? 'bg-amber-500'
                          : 'bg-[#D4C4A8]'
                        : 'bg-gray-300'
                    }`}
                  />
                  <p
                    className={`text-xs font-semibold tracking-wide ${
                      active && m.value === 'coming_soon'
                        ? 'text-[#F0E8D8]'
                        : active && m.value === 'paused'
                        ? 'text-amber-800'
                        : active
                        ? 'text-green-800'
                        : 'text-[#0D0D0D]'
                    }`}
                  >
                    {m.label}
                  </p>
                </div>
                <p
                  className={`text-[11px] leading-snug ${
                    active && m.value === 'coming_soon' ? 'text-[#D4C4A8]' : 'text-gray-600'
                  }`}
                >
                  {m.desc}
                </p>
              </button>
            )
          })}
        </div>
      </div>

      <Separator className="bg-gray-200" />

      {/* Each screen's texts, under its own name. The one visitors see now
          comes first; a pause message typed while «Em breve» was chosen
          changed nothing anyone could see, which is what this replaces. */}
      {mode === 'coming_soon' ? [soonSection, pauseSection] : [pauseSection, soonSection]}

      <Separator className="bg-gray-200" />

      {/* The emails and Como Funciona moved to Textos — kept as a pointer so
          nobody goes looking for them here. */}
      <div className="p-4 bg-gray-50 border border-gray-200 rounded-sm space-y-2">
        <p className="text-sm font-semibold text-[#0D0D0D]">Emails e textos das páginas</p>
        <p className="text-[13px] text-gray-600 leading-relaxed">
          Todos os textos dos emails que os clientes recebem (o assunto, o título, a mensagem e
          as outras frases de cada um) estão em{' '}
          <Link href="/admin/content/emails" className="text-[#0D0D0D] underline hover:text-[#5C4030]">
            Textos → Emails aos clientes
          </Link>
          .
        </p>
        <p className="text-[13px] text-gray-600 leading-relaxed">
          Os textos de todas as páginas do site, uma a uma, estão em{' '}
          <Link href="/admin/content" className="text-[#0D0D0D] underline hover:text-[#5C4030]">
            Textos
          </Link>
          , no menu lateral.
        </p>
      </div>

      {saveButton}
    </div>
  )
}

/** One screen's texts: its name, when it shows, and a mark when it is the one visitors see now. */
function ScreenSection({
  title,
  live,
  when,
  children,
}: {
  title: string
  live: boolean
  when: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-5">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <p className="text-sm font-semibold text-[#0D0D0D]">{title}</p>
          {live && (
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#0D0D0D] text-white rounded-sm">
              É o que os visitantes veem
            </span>
          )}
        </div>
        <p className="text-[13px] text-gray-600">{when}</p>
      </div>
      {children}
    </section>
  )
}
