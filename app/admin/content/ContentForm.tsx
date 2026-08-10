'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { SECTIONS } from '@/app/about/AboutContent'
import { ABOUT_SLIDES, type SiteCopy, type AboutSlideCopy } from '@/lib/copy'
import type { Dictionary } from '@/lib/i18n/dictionaries'

const inputClass =
  'rounded-sm bg-white border-gray-300 focus:border-[#0D0D0D] text-[#0D0D0D] text-sm'
const labelClass = 'text-[10px] tracking-widest uppercase text-gray-500'

/** Lets the client see what the text will fall back to if they clear a field. */
function Hint({ text }: { text: string }) {
  return (
    <p className="text-[11px] text-gray-400 leading-snug whitespace-pre-line">
      Original: {text}
    </p>
  )
}

export function ContentForm({
  initialCopy,
  defaults,
}: {
  initialCopy: SiteCopy
  defaults: Dictionary
}) {
  const [copy, setCopy] = useState<SiteCopy>(initialCopy)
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

  async function handleSave() {
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('site_settings')
      .update({ copy, updated_at: new Date().toISOString() })
      .eq('id', 1)

    setSaving(false)

    if (error) {
      console.error('Copy save failed:', error)
      toast.error(`Erro ao guardar: ${error.message}`)
      return
    }
    toast.success('Guardado!', { description: 'Os textos do site foram atualizados.' })
  }

  const shortFields: Array<{
    key: keyof SiteCopy
    label: string
    fallback: string
    multiline?: boolean
  }> = [
    { key: 'heroEyebrow', label: 'Início — linha superior', fallback: defaults.home.eyebrow },
    { key: 'heroTagline', label: 'Início — frase (1.ª linha)', fallback: defaults.home.tagline },
    { key: 'heroTaglineSecond', label: 'Início — frase (2.ª linha)', fallback: defaults.home.taglineSecond },
    { key: 'footerTagline', label: 'Rodapé — descrição', fallback: defaults.footer.tagline, multiline: true },
    { key: 'productNote', label: 'Produto — nota artesanal', fallback: defaults.product.craftNote, multiline: true },
    { key: 'contactReply', label: 'Contactos — tempo de resposta', fallback: defaults.contact.replyTime },
    { key: 'comingSoonTitle', label: 'Em breve — título', fallback: defaults.comingSoon.title },
    { key: 'comingSoonBody', label: 'Em breve — texto (1.ª linha)', fallback: defaults.comingSoon.body },
    { key: 'comingSoonBodySecond', label: 'Em breve — texto (2.ª linha)', fallback: defaults.comingSoon.bodySecond },
  ]

  return (
    <div className="max-w-2xl space-y-10 pb-16">

      <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm">
        <p className="text-xs text-amber-800 leading-relaxed">
          Estes textos aplicam-se à <strong>versão portuguesa</strong> do site. A versão
          inglesa mantém as traduções originais.
        </p>
      </div>

      {/* ── Short strings ── */}
      <section className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Textos Gerais</p>
          <p className="text-xs text-gray-400">Frases curtas espalhadas pelo site.</p>
        </div>

        {shortFields.map((f) => (
          <div key={String(f.key)} className="space-y-1.5">
            <Label className={labelClass}>{f.label}</Label>
            {f.multiline ? (
              <Textarea
                value={(copy[f.key] as string) ?? ''}
                onChange={(e) => set(f.key, e.target.value as never)}
                rows={3}
                placeholder={f.fallback}
                className={`${inputClass} resize-none`}
              />
            ) : (
              <Input
                value={(copy[f.key] as string) ?? ''}
                onChange={(e) => set(f.key, e.target.value as never)}
                placeholder={f.fallback}
                className={`${inputClass} h-10`}
              />
            )}
            <Hint text={f.fallback} />
          </div>
        ))}
      </section>

      <Separator className="bg-gray-100" />

      {/* ── Sobre slides ── */}
      <section className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-[#0D0D0D] mb-1">Página &ldquo;Sobre&rdquo;</p>
          <p className="text-xs text-gray-400">
            Podes reescrever o texto de cada slide. A ordem, os layouts e as imagens
            mantêm-se.
          </p>
        </div>

        {ABOUT_SLIDES.map((slide) => {
          const original = SECTIONS.find((s) => s.id === slide.id)
          if (!original) return null
          const current = copy.about?.[slide.id] ?? {}

          return (
            <div
              key={slide.id}
              className="p-4 bg-white border border-gray-200 rounded-sm space-y-3"
            >
              <div>
                <p className="text-[10px] tracking-widest uppercase text-gray-400 font-medium">
                  {slide.name}
                </p>
                {slide.hint && (
                  <p className="text-[10px] text-gray-300 mt-0.5">{slide.hint}</p>
                )}
              </div>

              {original.label != null && (
                <div className="space-y-1.5">
                  <Label className={labelClass}>Etiqueta</Label>
                  <Input
                    value={current.label ?? ''}
                    onChange={(e) => setAbout(slide.id, 'label', e.target.value)}
                    placeholder={original.label}
                    className={`${inputClass} h-9`}
                  />
                  <Hint text={original.label} />
                </div>
              )}

              <div className="space-y-1.5">
                <Label className={labelClass}>Título</Label>
                <Textarea
                  value={current.title ?? ''}
                  onChange={(e) => setAbout(slide.id, 'title', e.target.value)}
                  rows={2}
                  placeholder={original.title}
                  className={`${inputClass} resize-none`}
                />
                <Hint text={original.title} />
                <p className="text-[10px] text-gray-300">
                  Usa Enter para partir o título em duas linhas.
                </p>
              </div>

              {original.body != null && (
                <div className="space-y-1.5">
                  <Label className={labelClass}>Texto</Label>
                  <Textarea
                    value={current.body ?? ''}
                    onChange={(e) => setAbout(slide.id, 'body', e.target.value)}
                    rows={4}
                    placeholder={original.body}
                    className={`${inputClass} resize-none`}
                  />
                  <Hint text={original.body} />
                </div>
              )}
            </div>
          )
        })}
      </section>

      <div className="sticky bottom-0 bg-[#F4F4F4] pt-4 pb-2 -mx-1 px-1">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-[#0D0D0D] text-white hover:bg-[#5C4030] tracking-widest uppercase text-xs font-medium rounded-sm h-11 px-8"
        >
          {saving ? 'A guardar...' : 'Guardar Textos'}
        </Button>
      </div>
    </div>
  )
}
