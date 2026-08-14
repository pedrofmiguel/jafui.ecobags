'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { Plus, X, ChevronUp, ChevronDown } from 'lucide-react'
import { SECTIONS } from '@/app/about/AboutContent'
import {
  ABOUT_SLIDES,
  HOW_IT_WORKS_DEFAULTS,
  type SiteCopy,
  type AboutSlideCopy,
  type HowItWorksStep,
} from '@/lib/copy'
import type { Dictionary } from '@/lib/i18n/dictionaries'

const inputClass =
  'rounded-sm bg-white border-gray-300 focus:border-[#0D0D0D] text-[#0D0D0D] text-sm'
const labelClass = 'text-[10px] tracking-widest uppercase text-gray-500'

interface ResolvedHowItWorks {
  eyebrow: string
  title: string
  intro: string
  steps: HowItWorksStep[]
  closingTitle: string
  closing: string
  cta: string
}

/** Groups the page into named blocks the client can jump between. */
function Section({
  id,
  number,
  title,
  where,
  children,
}: {
  id: string
  number: number
  title: string
  where: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-6">
      <div className="flex items-baseline gap-3 mb-1">
        <span className="text-[11px] text-gray-300 tabular-nums">
          {String(number).padStart(2, '0')}
        </span>
        <h2 className="text-base font-semibold text-[#0D0D0D]">{title}</h2>
      </div>
      <p className="text-xs text-gray-400 mb-5 ml-7">{where}</p>
      <div className="ml-0 sm:ml-7 space-y-5">{children}</div>
    </section>
  )
}

/** One labelled field with its current/original text shown underneath. */
function Field({
  label,
  value,
  onChange,
  original,
  rows,
  help,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  original?: string
  rows?: number
  help?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label className={labelClass}>{label}</Label>
      {rows ? (
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={rows}
          placeholder={original}
          className={`${inputClass} resize-none`}
        />
      ) : (
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={original}
          className={`${inputClass} h-10`}
        />
      )}
      {help && <p className="text-[10px] text-gray-300">{help}</p>}
      {original && (
        <p className="text-[11px] text-gray-400 leading-snug whitespace-pre-line">
          Original: {original}
        </p>
      )}
    </div>
  )
}

export function ContentForm({
  initialCopy,
  initialHowItWorks,
  defaults,
}: {
  initialCopy: SiteCopy
  initialHowItWorks: ResolvedHowItWorks
  defaults: Dictionary
}) {
  const [copy, setCopy] = useState<SiteCopy>(initialCopy)
  const [hiw, setHiw] = useState<ResolvedHowItWorks>(initialHowItWorks)
  const [saving, setSaving] = useState(false)

  function set<K extends keyof SiteCopy>(key: K, value: SiteCopy[K]) {
    setCopy((prev) => ({ ...prev, [key]: value }))
  }

  function setAbout(id: string, field: keyof AboutSlideCopy, value: string) {
    setCopy((prev) => ({
      ...prev,
      about: { ...prev.about, [id]: { ...prev.about?.[id], [field]: value } },
    }))
  }

  function setStep(index: number, field: keyof HowItWorksStep, value: string) {
    setHiw((prev) => ({
      ...prev,
      steps: prev.steps.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    }))
  }

  function addStep() {
    setHiw((prev) => ({ ...prev, steps: [...prev.steps, { title: '', body: '' }] }))
  }

  function removeStep(index: number) {
    if (!confirm('Eliminar este passo?')) return
    setHiw((prev) => ({ ...prev, steps: prev.steps.filter((_, i) => i !== index) }))
  }

  function moveStep(index: number, direction: -1 | 1) {
    const target = index + direction
    setHiw((prev) => {
      if (target < 0 || target >= prev.steps.length) return prev
      const steps = [...prev.steps]
      ;[steps[index], steps[target]] = [steps[target], steps[index]]
      return { ...prev, steps }
    })
  }

  async function handleSave() {
    if (hiw.steps.some((s) => !s.title.trim())) {
      toast.error('Todos os passos precisam de um título.')
      return
    }

    setSaving(true)
    const supabase = createClient()
    const payload: SiteCopy = { ...copy, howItWorks: hiw }

    const { error } = await supabase
      .from('site_settings')
      .update({ copy: payload, updated_at: new Date().toISOString() })
      .eq('id', 1)

    setSaving(false)

    if (error) {
      console.error('Copy save failed:', error)
      toast.error(`Erro ao guardar: ${error.message}`)
      return
    }
    toast.success('Guardado!', { description: 'Os textos do site foram atualizados.' })
  }

  const jumpLinks = [
    { id: 'inicial', label: 'Página Inicial' },
    { id: 'sobre', label: 'Sobre' },
    { id: 'como-funciona', label: 'Como Funciona' },
    { id: 'produto', label: 'Produto' },
    { id: 'contactos', label: 'Contactos' },
    { id: 'rodape', label: 'Rodapé' },
    { id: 'em-breve', label: 'Em Breve' },
  ]

  return (
    <div className="max-w-2xl pb-24">

      <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm mb-6 space-y-1.5">
        <p className="text-xs text-amber-800 leading-relaxed">
          Se deixares um campo <strong>vazio</strong>, volta a aparecer o texto original.
          Por baixo de cada campo podes ver qual é esse texto.
        </p>
        <p className="text-xs text-amber-800 leading-relaxed">
          Estes textos são os da <strong>versão portuguesa</strong>. A versão inglesa
          mantém as traduções.
        </p>
      </div>

      {/* Jump nav */}
      <div className="flex flex-wrap gap-1.5 mb-10 pb-6 border-b border-gray-200">
        {jumpLinks.map((l) => (
          <a
            key={l.id}
            href={`#${l.id}`}
            className="text-[10px] tracking-widest uppercase border border-gray-200 text-gray-500 px-3 py-1.5 rounded-sm hover:border-[#0D0D0D] hover:text-[#0D0D0D] transition-colors"
          >
            {l.label}
          </a>
        ))}
      </div>

      <div className="space-y-12">

        <Section id="inicial" number={1} title="Página Inicial" where="O que aparece por cima dos produtos, na entrada do site.">
          <Field
            label="Linha pequena (por cima do logótipo)"
            value={copy.heroEyebrow ?? ''}
            onChange={(v) => set('heroEyebrow', v)}
            original={defaults.home.eyebrow}
          />
          <Field
            label="Frase — 1.ª linha"
            value={copy.heroTagline ?? ''}
            onChange={(v) => set('heroTagline', v)}
            original={defaults.home.tagline}
          />
          <Field
            label="Frase — 2.ª linha"
            value={copy.heroTaglineSecond ?? ''}
            onChange={(v) => set('heroTaglineSecond', v)}
            original={defaults.home.taglineSecond}
          />
        </Section>

        <Section id="sobre" number={2} title='Página "Sobre"' where="Os 10 ecrãs da tua história. A ordem e o desenho mantêm-se — só mudas as palavras.">
          {ABOUT_SLIDES.map((slide) => {
            const original = SECTIONS.find((s) => s.id === slide.id)
            if (!original) return null
            const current = copy.about?.[slide.id] ?? {}

            return (
              <div key={slide.id} className="p-4 bg-white border border-gray-200 rounded-sm space-y-4">
                <div>
                  <p className="text-[10px] tracking-widest uppercase text-gray-400 font-medium">
                    {slide.name}
                  </p>
                  {slide.hint && <p className="text-[10px] text-gray-300 mt-0.5">{slide.hint}</p>}
                </div>

                {original.label != null && (
                  <Field
                    label="Etiqueta"
                    value={current.label ?? ''}
                    onChange={(v) => setAbout(slide.id, 'label', v)}
                    original={original.label}
                  />
                )}
                <Field
                  label="Título"
                  value={current.title ?? ''}
                  onChange={(v) => setAbout(slide.id, 'title', v)}
                  original={original.title}
                  rows={2}
                  help="Carrega Enter para partir o título em duas linhas."
                />
                {original.body != null && (
                  <Field
                    label="Texto"
                    value={current.body ?? ''}
                    onChange={(v) => setAbout(slide.id, 'body', v)}
                    original={original.body}
                    rows={4}
                  />
                )}
              </div>
            )
          })}
        </Section>

        <Section id="como-funciona" number={3} title='Página "Como Funciona"' where="Explica o processo de compra. Podes acrescentar ou remover passos — a linha do tempo ajusta-se sozinha.">
          <Field
            label="Linha pequena (topo)"
            value={hiw.eyebrow}
            onChange={(v) => setHiw((p) => ({ ...p, eyebrow: v }))}
            original={HOW_IT_WORKS_DEFAULTS.eyebrow}
          />
          <Field
            label="Título da página"
            value={hiw.title}
            onChange={(v) => setHiw((p) => ({ ...p, title: v }))}
            original={HOW_IT_WORKS_DEFAULTS.title}
          />
          <Field
            label="Introdução"
            value={hiw.intro}
            onChange={(v) => setHiw((p) => ({ ...p, intro: v }))}
            original={HOW_IT_WORKS_DEFAULTS.intro}
            rows={3}
          />

          <div className="space-y-3">
            <p className="text-[10px] tracking-widest uppercase text-gray-500">
              Passos ({hiw.steps.length})
            </p>

            {hiw.steps.map((step, i) => (
              <div key={i} className="p-4 bg-white border border-gray-200 rounded-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] tracking-widest uppercase text-gray-400 font-medium">
                    Passo {String(i + 1).padStart(2, '0')}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveStep(i, -1)}
                      disabled={i === 0}
                      aria-label="Mover para cima"
                      className="text-gray-300 hover:text-[#0D0D0D] disabled:opacity-30 disabled:hover:text-gray-300 transition-colors p-1"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStep(i, 1)}
                      disabled={i === hiw.steps.length - 1}
                      aria-label="Mover para baixo"
                      className="text-gray-300 hover:text-[#0D0D0D] disabled:opacity-30 disabled:hover:text-gray-300 transition-colors p-1"
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStep(i)}
                      aria-label={`Eliminar passo ${i + 1}`}
                      className="text-gray-300 hover:text-red-500 transition-colors p-1 ml-1"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className={labelClass}>Título do passo</Label>
                  <Input
                    value={step.title}
                    onChange={(e) => setStep(i, 'title', e.target.value)}
                    className={`${inputClass} h-9`}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className={labelClass}>Descrição</Label>
                  <Textarea
                    value={step.body}
                    onChange={(e) => setStep(i, 'body', e.target.value)}
                    rows={3}
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addStep}
              className="flex items-center gap-2 px-4 h-9 bg-[#0D0D0D] text-white text-[10px] tracking-widest uppercase hover:bg-[#5C4030] transition-colors rounded-sm"
            >
              <Plus size={12} /> Acrescentar Passo
            </button>
          </div>

          <Field
            label="Caixa final — título"
            value={hiw.closingTitle}
            onChange={(v) => setHiw((p) => ({ ...p, closingTitle: v }))}
            original={HOW_IT_WORKS_DEFAULTS.closingTitle}
          />
          <Field
            label="Caixa final — texto"
            value={hiw.closing}
            onChange={(v) => setHiw((p) => ({ ...p, closing: v }))}
            original={HOW_IT_WORKS_DEFAULTS.closing}
            rows={3}
          />
          <Field
            label="Botão no fim da página"
            value={hiw.cta}
            onChange={(v) => setHiw((p) => ({ ...p, cta: v }))}
            original={HOW_IT_WORKS_DEFAULTS.cta}
          />
        </Section>

        <Section id="produto" number={4} title="Página de Produto" where="A nota que aparece por baixo do botão de compra, em todos os produtos.">
          <Field
            label="Nota artesanal"
            value={copy.productNote ?? ''}
            onChange={(v) => set('productNote', v)}
            original={defaults.product.craftNote}
            rows={3}
          />
        </Section>

        <Section id="contactos" number={5} title="Contactos" where="Ao lado do formulário de contacto.">
          <Field
            label="Tempo de resposta"
            value={copy.contactReply ?? ''}
            onChange={(v) => set('contactReply', v)}
            original={defaults.contact.replyTime}
          />
        </Section>

        <Section id="rodape" number={6} title="Rodapé" where="No fundo de todas as páginas do site.">
          <Field
            label="Descrição do atelier"
            value={copy.footerTagline ?? ''}
            onChange={(v) => set('footerTagline', v)}
            original={defaults.footer.tagline}
            rows={3}
          />
        </Section>

        <Section id="em-breve" number={7} title='Ecrã "Em Breve"' where='Só aparece quando pões o site em modo "Em breve", nas Definições.'>
          <Field
            label="Título"
            value={copy.comingSoonTitle ?? ''}
            onChange={(v) => set('comingSoonTitle', v)}
            original={defaults.comingSoon.title}
          />
          <Field
            label="Texto — 1.ª linha"
            value={copy.comingSoonBody ?? ''}
            onChange={(v) => set('comingSoonBody', v)}
            original={defaults.comingSoon.body}
          />
          <Field
            label="Texto — 2.ª linha"
            value={copy.comingSoonBodySecond ?? ''}
            onChange={(v) => set('comingSoonBodySecond', v)}
            original={defaults.comingSoon.bodySecond}
          />
        </Section>
      </div>

      {/* Save bar */}
      <div className="sticky bottom-0 mt-10 bg-[#F4F4F4] border-t border-gray-200 pt-4 pb-4">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-[#0D0D0D] text-white hover:bg-[#5C4030] tracking-widest uppercase text-xs font-medium rounded-sm h-11 px-8"
        >
          {saving ? 'A guardar...' : 'Guardar Textos'}
        </Button>
        <span className="ml-3 text-xs text-gray-400">
          Guarda todas as secções de uma vez.
        </span>
      </div>
    </div>
  )
}
