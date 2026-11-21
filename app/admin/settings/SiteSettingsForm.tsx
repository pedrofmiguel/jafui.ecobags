'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { adminInput as inputClass, adminLabel as labelClass } from '../adminStyles'

type SiteMode = 'active' | 'paused' | 'coming_soon'

interface Settings {
  is_paused: boolean
  site_mode?: SiteMode
  pause_title: string
  pause_message: string
  email_pending_subject?: string
  email_pending_body?: string
  email_approved_subject?: string
  email_approved_body?: string
  email_declined_subject?: string
  email_declined_body?: string
  email_sent_subject?: string
  email_sent_body?: string
  /** Present once migrations/2026-11-19-order-statuses.sql has run. */
  email_processing_subject?: string
  email_processing_body?: string
  email_returned_subject?: string
  email_returned_body?: string
  hiw_intro?: string
  hiw_step1_title?: string
  hiw_step1_body?: string
  hiw_step2_title?: string
  hiw_step2_body?: string
  hiw_step3_title?: string
  hiw_step3_body?: string
  hiw_step4_title?: string
  hiw_step4_body?: string
  hiw_closing?: string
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
  { value: 'paused', label: 'Pausada', desc: 'Os visitantes veem a mensagem de pausa definida abaixo.' },
  { value: 'coming_soon', label: 'Em breve', desc: 'Ecrã preto com o logótipo e as redes sociais. Esconde a loja por completo.' },
]

export function SiteSettingsForm({ settings }: { settings: Settings | null }) {
  // Falls back to the legacy boolean for rows saved before site_mode existed.
  const [mode, setMode] = useState<SiteMode>(
    settings?.site_mode ?? (settings?.is_paused ? 'paused' : 'active')
  )
  const [title, setTitle] = useState(settings?.pause_title ?? 'Voltamos em breve')
  const [message, setMessage] = useState(settings?.pause_message ?? '')
  const [loading, setLoading] = useState(false)

  const [pendingSubject, setPendingSubject] = useState(settings?.email_pending_subject ?? 'Recebemos o teu pedido — Jafui Ecobags')
  const [pendingBody, setPendingBody] = useState(settings?.email_pending_body ?? 'Obrigada pela tua encomenda! Vamos analisá-la e entraremos em contacto contigo em breve com os próximos passos.')
  const [approvedSubject, setApprovedSubject] = useState(settings?.email_approved_subject ?? 'O teu pedido foi aprovado — Jafui Ecobags')
  const [approvedBody, setApprovedBody] = useState(settings?.email_approved_body ?? 'Boa notícia! O teu pedido foi aprovado. Usa o botão abaixo para concluir o pagamento.')
  const [declinedSubject, setDeclinedSubject] = useState(settings?.email_declined_subject ?? 'Atualização sobre o teu pedido — Jafui Ecobags')
  const [declinedBody, setDeclinedBody] = useState(settings?.email_declined_body ?? 'Lamentamos, mas não nos foi possível satisfazer o teu pedido neste momento devido à disponibilidade de stock.')
  const [sentSubject, setSentSubject] = useState(settings?.email_sent_subject ?? 'A tua encomenda seguiu viagem — Jafui Ecobags')
  const [sentBody, setSentBody] = useState(settings?.email_sent_body ?? 'A tua encomenda já saiu do atelier! Vais recebê-la em breve.')
  const [processingSubject, setProcessingSubject] = useState(settings?.email_processing_subject ?? 'Pagamento recebido — Já Fui Ecobags')
  const [processingBody, setProcessingBody] = useState(settings?.email_processing_body ?? 'Recebemos o teu pagamento. A tua encomenda está agora a ser preparada no atelier e avisamos-te assim que seguir.')
  const [returnedSubject, setReturnedSubject] = useState(settings?.email_returned_subject ?? 'Recebemos a tua devolução — Já Fui Ecobags')
  const [returnedBody, setReturnedBody] = useState(settings?.email_returned_body ?? 'A tua encomenda foi devolvida e já chegou ao atelier. Vamos tratar do reembolso e entramos em contacto contigo se precisarmos de mais alguma informação.')
  // The two newer emails have columns only once the order-statuses
  // migration has run; until then they are left out of the save, so the
  // rest of the page still saves.
  const hasNewEmails = !!settings && 'email_processing_subject' in settings

  function applyPreset(preset: (typeof PRESETS)[number]) {
    setTitle(preset.title)
    setMessage(preset.message)
  }

  async function handleSave() {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('site_settings')
      .update({
        site_mode: mode,
        // Kept in sync so anything still reading the old flag stays correct.
        is_paused: mode === 'paused',
        pause_title: title,
        pause_message: message,
        email_pending_subject: pendingSubject,
        email_pending_body: pendingBody,
        email_approved_subject: approvedSubject,
        email_approved_body: approvedBody,
        email_declined_subject: declinedSubject,
        email_declined_body: declinedBody,
        email_sent_subject: sentSubject,
        email_sent_body: sentBody,
        ...(hasNewEmails
          ? {
              email_processing_subject: processingSubject,
              email_processing_body: processingBody,
              email_returned_subject: returnedSubject,
              email_returned_body: returnedBody,
            }
          : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)

    if (error) {
      console.error('Settings save failed:', error)
      toast.error(`Erro ao guardar: ${error.message}`)
    } else {
      toast.success('Guardado!', { description: 'As definições foram atualizadas.' })
    }
    setLoading(false)
  }

  return (
    <div className="max-w-lg space-y-8">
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
                onClick={() => setMode(m.value)}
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

        {mode === 'coming_soon' && (
          <div className="p-4 bg-[#0D0D0D] rounded-sm">
            <p className="text-[11px] font-semibold tracking-wide uppercase text-[#D4C4A8]/60 mb-1.5">
              O que os visitantes veem
            </p>
            <p className="text-xs text-[#F0E8D8] leading-relaxed">
              Página preta com o logótipo Já Fui, o texto <strong>&ldquo;Em Breve&rdquo;</strong> e
              links para Instagram, Facebook e email. A loja, os produtos e o carrinho ficam
              inacessíveis.
            </p>
          </div>
        )}
      </div>

      <Separator className="bg-gray-100" />

      {/* Pause message */}
      <div className={`space-y-5 transition-opacity ${mode === 'paused' ? '' : 'opacity-50'}`}>
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Mensagem de pausa</p>
          <p className="text-[13px] text-gray-600">É o que os visitantes veem quando o site está pausado.</p>
        </div>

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
          <Input value={title} onChange={(e) => setTitle(e.target.value)} className={`${inputClass} h-10`} />
        </div>

        <div className="space-y-1.5">
          <Label className={labelClass}>
            Mensagem <span className="normal-case text-gray-600">(opcional)</span>
          </Label>
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className={`${inputClass} resize-none`}
          />
        </div>

        {(title || message) && (
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-sm space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-600">Pré-visualização</p>
            <p className="text-sm font-semibold text-[#0D0D0D] uppercase tracking-wide">{title}</p>
            {message && <p className="text-xs text-gray-500 leading-relaxed">{message}</p>}
          </div>
        )}
      </div>

      <Separator className="bg-gray-100" />

      {/* Email templates */}
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Templates de Email</p>
          <p className="text-[13px] text-gray-600">Personaliza as mensagens enviadas aos clientes em cada fase da encomenda.</p>
        </div>

        {[
          {
            label: '1 — Pedido Recebido (pendente aprovação)',
            subject: pendingSubject,
            onSubject: setPendingSubject,
            body: pendingBody,
            onBody: setPendingBody,
          },
          {
            label: '2 — Pedido Aprovado (detalhes de pagamento)',
            subject: approvedSubject,
            onSubject: setApprovedSubject,
            body: approvedBody,
            onBody: setApprovedBody,
          },
          {
            label: '3 — Pedido Recusado',
            subject: declinedSubject,
            onSubject: setDeclinedSubject,
            body: declinedBody,
            onBody: setDeclinedBody,
          },
          {
            label: '4 — Pagamento Recebido (em processamento)',
            subject: processingSubject,
            onSubject: setProcessingSubject,
            body: processingBody,
            onBody: setProcessingBody,
            isNew: true,
          },
          {
            label: '5 — Encomenda Enviada / Entregue',
            subject: sentSubject,
            onSubject: setSentSubject,
            body: sentBody,
            onBody: setSentBody,
          },
          {
            label: '6 — Encomenda Devolvida',
            subject: returnedSubject,
            onSubject: setReturnedSubject,
            body: returnedBody,
            onBody: setReturnedBody,
            isNew: true,
          },
        ].map((t) => (
          <div key={t.label} className="space-y-3 p-4 bg-white border border-gray-200 rounded-sm">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600 font-medium">{t.label}</p>
            {'isNew' in t && !hasNewEmails && (
              <p className="text-xs text-amber-700">
                Ainda não se pode guardar: falta correr a migração 2026-11-19-order-statuses.sql. Até lá, o email usa este texto.
              </p>
            )}
            <div className="space-y-1.5">
              <Label className={labelClass}>Assunto</Label>
              <Input value={t.subject} onChange={(e) => t.onSubject(e.target.value)} className={`${inputClass} h-9`} />
            </div>
            <div className="space-y-1.5">
              <Label className={labelClass}>Mensagem</Label>
              <Textarea value={t.body} onChange={(e) => t.onBody(e.target.value)} rows={3} className={`${inputClass} resize-none`} />
            </div>
          </div>
        ))}
      </div>

      <Separator className="bg-gray-100" />

      {/* Como Funciona moved to Textos do Site — kept as a pointer so nobody
          goes looking for it here. */}
      <div className="p-4 bg-gray-50 border border-gray-200 rounded-sm">
        <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Textos das páginas</p>
        <p className="text-[13px] text-gray-600 leading-relaxed">
          Os textos da página &ldquo;Como Funciona&rdquo;, da página inicial, do
          &ldquo;Sobre&rdquo; e do rodapé passaram para a secção{' '}
          <a href="/admin/content" className="text-[#0D0D0D] underline hover:text-[#5C4030]">
            Textos
          </a>{' '}
          no menu lateral.
        </p>
      </div>

      <Button
        onClick={handleSave}
        disabled={loading}
        className="bg-[#0D0D0D] text-white hover:bg-gray-800 tracking-widest uppercase text-xs font-medium rounded-sm h-11 px-8"
      >
        {loading ? 'A guardar...' : 'Guardar Definições'}
      </Button>
    </div>
  )
}
