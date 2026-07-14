'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'

interface Settings {
  is_paused: boolean
  pause_title: string
  pause_message: string
  email_pending_subject?: string
  email_pending_body?: string
  email_approved_subject?: string
  email_approved_body?: string
  email_declined_subject?: string
  email_declined_body?: string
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

const inputClass = 'rounded-sm bg-white border-gray-300 focus:border-[#0D0D0D] text-[#0D0D0D] text-sm'
const labelClass = 'text-[10px] tracking-widest uppercase text-gray-500'

export function SiteSettingsForm({ settings }: { settings: Settings | null }) {
  const [isPaused, setIsPaused] = useState(settings?.is_paused ?? false)
  const [title, setTitle] = useState(settings?.pause_title ?? 'Voltamos em breve')
  const [message, setMessage] = useState(settings?.pause_message ?? '')
  const [loading, setLoading] = useState(false)

  const [pendingSubject, setPendingSubject] = useState(settings?.email_pending_subject ?? 'Recebemos o teu pedido — Jafui Ecobags')
  const [pendingBody, setPendingBody] = useState(settings?.email_pending_body ?? 'Obrigada pela tua encomenda! Vamos analisá-la e entraremos em contacto contigo em breve com os próximos passos.')
  const [approvedSubject, setApprovedSubject] = useState(settings?.email_approved_subject ?? 'O teu pedido foi aprovado — Jafui Ecobags')
  const [approvedBody, setApprovedBody] = useState(settings?.email_approved_body ?? 'Boa notícia! O teu pedido foi aprovado. Usa o botão abaixo para concluir o pagamento.')
  const [declinedSubject, setDeclinedSubject] = useState(settings?.email_declined_subject ?? 'Atualização sobre o teu pedido — Jafui Ecobags')
  const [declinedBody, setDeclinedBody] = useState(settings?.email_declined_body ?? 'Lamentamos, mas não nos foi possível satisfazer o teu pedido neste momento devido à disponibilidade de stock.')

  const [hiwIntro, setHiwIntro] = useState(settings?.hiw_intro ?? 'No Atelier Já Fui, cada peça é única e irrepetível. Como trabalhamos com materiais de upcycling e stocks muito limitados, o nosso processo de venda é personalizado.')
  const [hiwStep1Title, setHiwStep1Title] = useState(settings?.hiw_step1_title ?? 'Escolhe a tua peça')
  const [hiwStep1Body, setHiwStep1Body] = useState(settings?.hiw_step1_body ?? 'Adiciona os teus artigos favoritos ao carrinho e finaliza o pedido.')
  const [hiwStep2Title, setHiwStep2Title] = useState(settings?.hiw_step2_title ?? 'Estado Pendente')
  const [hiwStep2Body, setHiwStep2Body] = useState(settings?.hiw_step2_body ?? 'Neste momento, a tua encomenda ficará "Pendente". Não será feito qualquer pagamento imediato.')
  const [hiwStep3Title, setHiwStep3Title] = useState(settings?.hiw_step3_title ?? 'Validação Manual')
  const [hiwStep3Body, setHiwStep3Body] = useState(settings?.hiw_step3_body ?? 'Nós recebemos o teu pedido e verificamos fisicamente se a peça ainda está disponível no atelier, uma vez que também vendemos em mercados, eventos e outros pontos de venda.')
  const [hiwStep4Title, setHiwStep4Title] = useState(settings?.hiw_step4_title ?? 'Confirmação')
  const [hiwStep4Body, setHiwStep4Body] = useState(settings?.hiw_step4_body ?? 'Assim que validarmos o stock, enviamos-te um e-mail com os detalhes para pagamento e finalização do envio. Terás 48 horas para este processo.')
  const [hiwClosing, setHiwClosing] = useState(settings?.hiw_closing ?? 'Desta forma, garantimos que cada peça chega às mãos certas sem margem para erro!')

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
        is_paused: isPaused,
        pause_title: title,
        pause_message: message,
        email_pending_subject: pendingSubject,
        email_pending_body: pendingBody,
        email_approved_subject: approvedSubject,
        email_approved_body: approvedBody,
        email_declined_subject: declinedSubject,
        email_declined_body: declinedBody,
        hiw_intro: hiwIntro,
        hiw_step1_title: hiwStep1Title,
        hiw_step1_body: hiwStep1Body,
        hiw_step2_title: hiwStep2Title,
        hiw_step2_body: hiwStep2Body,
        hiw_step3_title: hiwStep3Title,
        hiw_step3_body: hiwStep3Body,
        hiw_step4_title: hiwStep4Title,
        hiw_step4_body: hiwStep4Body,
        hiw_closing: hiwClosing,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)

    if (error) {
      toast.error('Erro ao guardar definições')
    } else {
      toast.success('Definições guardadas')
    }
    setLoading(false)
  }

  return (
    <div className="max-w-lg space-y-8">
      {/* Main toggle */}
      <div className={`p-5 border rounded-sm transition-colors ${isPaused ? 'border-amber-300 bg-amber-50' : 'border-gray-200 bg-white'}`}>
        <label className="flex items-center justify-between cursor-pointer gap-4">
          <div>
            <p className={`text-sm font-semibold ${isPaused ? 'text-amber-700' : 'text-[#0D0D0D]'}`}>
              {isPaused ? 'Site pausado' : 'Site ativo'}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {isPaused
                ? 'Todas as páginas públicas estão ocultas. Apenas /admin está acessível.'
                : 'A loja está aberta e visível para todos.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsPaused((v) => !v)}
            className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${isPaused ? 'bg-amber-500' : 'bg-gray-300'}`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${isPaused ? 'translate-x-5' : 'translate-x-0'}`}
            />
          </button>
        </label>
      </div>

      <Separator className="bg-gray-100" />

      {/* Pause message */}
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Mensagem de pausa</p>
          <p className="text-xs text-gray-400">É o que os visitantes veem quando o site está pausado.</p>
        </div>

        <div className="space-y-1.5">
          <Label className={labelClass}>Predefinições rápidas</Label>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-3 py-1.5 text-[10px] tracking-widest uppercase border border-gray-200 text-gray-600 hover:border-[#0D0D0D] hover:text-[#0D0D0D] transition-colors rounded-sm"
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
            Mensagem <span className="normal-case text-gray-400">(opcional)</span>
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
            <p className="text-[9px] tracking-widest uppercase text-gray-400">Pré-visualização</p>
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
          <p className="text-xs text-gray-400">Personaliza as mensagens enviadas aos clientes em cada fase da encomenda.</p>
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
        ].map((t) => (
          <div key={t.label} className="space-y-3 p-4 bg-white border border-gray-200 rounded-sm">
            <p className="text-[10px] tracking-widest uppercase text-gray-400 font-medium">{t.label}</p>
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

      {/* Como Funciona */}
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Como Funciona</p>
          <p className="text-xs text-gray-400">Texto da página pública explicando o processo de compra.</p>
        </div>

        <div className="space-y-1.5">
          <Label className={labelClass}>Introdução</Label>
          <Textarea value={hiwIntro} onChange={(e) => setHiwIntro(e.target.value)} rows={3} className={`${inputClass} resize-none`} />
        </div>

        {[
          { num: '01', title: hiwStep1Title, onTitle: setHiwStep1Title, body: hiwStep1Body, onBody: setHiwStep1Body },
          { num: '02', title: hiwStep2Title, onTitle: setHiwStep2Title, body: hiwStep2Body, onBody: setHiwStep2Body },
          { num: '03', title: hiwStep3Title, onTitle: setHiwStep3Title, body: hiwStep3Body, onBody: setHiwStep3Body },
          { num: '04', title: hiwStep4Title, onTitle: setHiwStep4Title, body: hiwStep4Body, onBody: setHiwStep4Body },
        ].map((step) => (
          <div key={step.num} className="space-y-3 p-4 bg-white border border-gray-200 rounded-sm">
            <p className="text-[10px] tracking-widest uppercase text-gray-400 font-medium">Passo {step.num}</p>
            <div className="space-y-1.5">
              <Label className={labelClass}>Título</Label>
              <Input value={step.title} onChange={(e) => step.onTitle(e.target.value)} className={`${inputClass} h-9`} />
            </div>
            <div className="space-y-1.5">
              <Label className={labelClass}>Descrição</Label>
              <Textarea value={step.body} onChange={(e) => step.onBody(e.target.value)} rows={3} className={`${inputClass} resize-none`} />
            </div>
          </div>
        ))}

        <div className="space-y-1.5">
          <Label className={labelClass}>Nota de fecho</Label>
          <Textarea value={hiwClosing} onChange={(e) => setHiwClosing(e.target.value)} rows={2} className={`${inputClass} resize-none`} />
        </div>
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
