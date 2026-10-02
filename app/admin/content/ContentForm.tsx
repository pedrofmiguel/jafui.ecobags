'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { Plus, X, Upload, ChevronUp, ChevronDown } from 'lucide-react'
import { SECTIONS } from '@/app/about/AboutContent'
import {
  ABOUT_SLIDES,
  HOW_IT_WORKS_DEFAULTS,
  type LocalisedCopy,
  type SiteCopy,
  type AboutSlideCopy,
  type AboutCardCopy,
  type HowItWorksStep,
  type HeroSlide,
} from '@/lib/copy'
import { LOCALES, type Dictionary, type Locale } from '@/lib/i18n/dictionaries'
import { adminInput as inputClass, adminLabel as labelClass } from '../adminStyles'

interface ResolvedHowItWorks {
  eyebrow: string
  title: string
  intro: string
  steps: HowItWorksStep[]
  closingTitle: string
  closing: string
  cta: string
}

const TAB_LABELS: Record<Locale, string> = { pt: 'Português', en: 'English' }

/** Newlines survive to the page, so Enter is how a break is forced. */
const ENTER_HELP = 'Carrega Enter onde quiseres partir a linha.'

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
    <section id={id} className="scroll-mt-24">
      <div className="flex items-baseline gap-3 mb-1">
        <span className="text-[11px] text-gray-500 tabular-nums">
          {String(number).padStart(2, '0')}
        </span>
        <h2 className="text-base font-semibold text-[#0D0D0D]">{title}</h2>
      </div>
      <p className="text-[13px] text-gray-600 mb-5 ml-7">{where}</p>
      <div className="ml-0 sm:ml-7 space-y-5">{children}</div>
    </section>
  )
}

function heroPhotoPath(file: File): string {
  const ext = file.name.split('.').pop()
  return `hero/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
}

function aboutPhotoPath(file: File): string {
  const ext = file.name.split('.').pop()
  return `about/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
}

function Field({
  label,
  value,
  onChange,
  original,
  originalLabel = 'Original',
  rows,
  help,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  original?: string
  originalLabel?: string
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
      {help && <p className="text-xs text-gray-500">{help}</p>}
      {original && (
        <p className="text-[13px] text-gray-600 leading-relaxed whitespace-pre-line">
          {originalLabel}: {original}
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
  initialCopy: LocalisedCopy
  initialHowItWorks: Record<Locale, ResolvedHowItWorks>
  defaults: Record<Locale, Dictionary>
}) {
  const [tab, setTab] = useState<Locale>('pt')
  const [copy, setCopy] = useState<LocalisedCopy>(initialCopy)
  const [hiw, setHiw] = useState<Record<Locale, ResolvedHowItWorks>>(initialHowItWorks)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  // Everything below reads and writes the ACTIVE tab's slice, so switching
  // tabs never discards unsaved edits on the other one.
  const current: SiteCopy = copy[tab] ?? {}
  const d = defaults[tab]
  const h = hiw[tab]
  const isEn = tab === 'en'

  // Sobre and Como Funciona have no translated defaults — they live in code
  // as Portuguese. On the English tab, show that text as a reference to
  // translate from rather than calling it the "original".
  const refLabel = isEn ? 'Português' : 'Original'

  function set<K extends keyof SiteCopy>(key: K, value: SiteCopy[K]) {
    setDirty(true)
    setCopy((prev) => ({ ...prev, [tab]: { ...prev[tab], [key]: value } }))
  }

  /** Writes one field of one hero panel, padding the list to its position. */
  function setHero(index: number, field: keyof HeroSlide, value: string) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev[tab] ?? {}
      const next = [...(slice.hero ?? [])]
      while (next.length <= index) next.push({})
      next[index] = { ...next[index], [field]: value }
      return { ...prev, [tab]: { ...slice, hero: next } }
    })
  }

  function addHeroSlide() {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev[tab] ?? {}
      return { ...prev, [tab]: { ...slice, hero: [...(slice.hero ?? []), {}] } }
    })
  }

  function removeHeroSlide(index: number) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev[tab] ?? {}
      return {
        ...prev,
        [tab]: { ...slice, hero: (slice.hero ?? []).filter((_, i) => i !== index) },
      }
    })
  }

  const [heroUploading, setHeroUploading] = useState<number | null>(null)

  async function uploadHeroImage(index: number, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setHeroUploading(index)
    const supabase = createClient()
    const path = heroPhotoPath(file)
    const { error } = await supabase.storage.from('product-images').upload(path, file)
    if (error) {
      toast.error(`Erro no upload: ${error.message}`)
    } else {
      const { data } = supabase.storage.from('product-images').getPublicUrl(path)
      setHero(index, 'image', data.publicUrl)
    }
    setHeroUploading(null)
    // Lets the same file be chosen again after a removal.
    e.target.value = ''
  }

  function setAbout(id: string, field: keyof AboutSlideCopy, value: string) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev[tab] ?? {}
      return {
        ...prev,
        [tab]: {
          ...slice,
          about: { ...slice.about, [id]: { ...slice.about?.[id], [field]: value } },
        },
      }
    })
  }

  const [uploadingId, setUploadingId] = useState<string | null>(null)

  function setAboutImages(id: string, images: string[]) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev[tab] ?? {}
      return {
        ...prev,
        [tab]: {
          ...slice,
          about: { ...slice.about, [id]: { ...slice.about?.[id], images } },
        },
      }
    })
  }

  /**
   * Captions are index-matched to images, so the array is padded out to the
   * photo's position rather than pushed onto. Writing index 2 of a one-entry
   * array would otherwise land at index 1 and caption the wrong photograph.
   */
  function setAboutCaption(id: string, index: number, field: 'title' | 'body', value: string) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev[tab] ?? {}
      const slide = slice.about?.[id] ?? {}
      const next = [...(slide.captions ?? [])]
      while (next.length <= index) next.push({})
      next[index] = { ...next[index], [field]: value }
      return {
        ...prev,
        [tab]: { ...slice, about: { ...slice.about, [id]: { ...slide, captions: next } } },
      }
    })
  }

  /** Drops a photo and the caption that belongs to it, keeping the pairing. */
  function removeAboutPhoto(id: string, index: number) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev[tab] ?? {}
      const slide = slice.about?.[id] ?? {}
      return {
        ...prev,
        [tab]: {
          ...slice,
          about: {
            ...slice.about,
            [id]: {
              ...slide,
              images: (slide.images ?? []).filter((_, j) => j !== index),
              captions: (slide.captions ?? []).filter((_, j) => j !== index),
            },
          },
        },
      }
    })
  }

  async function uploadAboutPhotos(
    id: string,
    current: string[],
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploadingId(id)
    const supabase = createClient()
    const urls: string[] = []
    for (const file of Array.from(files)) {
      const path = aboutPhotoPath(file)
      const { error } = await supabase.storage.from('product-images').upload(path, file)
      if (error) {
        toast.error(`Erro no upload: ${error.message}`)
      } else {
        const { data } = supabase.storage.from('product-images').getPublicUrl(path)
        urls.push(data.publicUrl)
      }
    }
    setAboutImages(id, [...current, ...urls])
    setUploadingId(null)
    // Lets the same file be chosen again after a removal.
    e.target.value = ''
  }

  function setAboutCard(
    id: string,
    index: number,
    field: keyof AboutCardCopy,
    value: string,
    total: number
  ) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev[tab] ?? {}
      const slide = slice.about?.[id] ?? {}
      // Overrides are positional, so pad to full length rather than leaving holes.
      const cards: AboutCardCopy[] = Array.from(
        { length: total },
        (_, i) => slide.cards?.[i] ?? {}
      )
      cards[index] = { ...cards[index], [field]: value }
      return {
        ...prev,
        [tab]: { ...slice, about: { ...slice.about, [id]: { ...slide, cards } } },
      }
    })
  }

  function patchHiw(patch: Partial<ResolvedHowItWorks>) {
    setDirty(true)
    setHiw((prev) => ({ ...prev, [tab]: { ...prev[tab], ...patch } }))
  }

  function setStep(index: number, field: keyof HowItWorksStep, value: string) {
    patchHiw({
      steps: h.steps.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    })
  }

  function addStep() {
    patchHiw({ steps: [...h.steps, { title: '', body: '' }] })
  }

  function removeStep(index: number) {
    if (!confirm('Eliminar este passo?')) return
    patchHiw({ steps: h.steps.filter((_, i) => i !== index) })
  }

  function moveStep(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= h.steps.length) return
    const steps = [...h.steps]
    const swap = steps[index]
    steps[index] = steps[target]
    steps[target] = swap
    patchHiw({ steps })
  }

  async function handleSave() {
    // Validate BOTH locales — a step missing its title on the inactive tab
    // would otherwise be saved silently.
    for (const l of LOCALES) {
      if (hiw[l].steps.some((s) => !s.title.trim())) {
        setTab(l)
        toast.error(`Todos os passos precisam de um título (${TAB_LABELS[l]}).`)
        return
      }
    }

    setSaving(true)
    const supabase = createClient()
    const payload: LocalisedCopy = {
      pt: { ...copy.pt, howItWorks: hiw.pt },
      en: { ...copy.en, howItWorks: hiw.en },
    }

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
    setDirty(false)
    toast.success('Guardado!', { description: 'As duas versões foram atualizadas.' })
  }

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const jumpLinks = [
    { id: 'menu', label: 'Menu' },
    { id: 'inicial', label: 'Página Inicial' },
    { id: 'sobre', label: 'Sobre' },
    { id: 'como-funciona', label: 'Como Funciona' },
    { id: 'produto', label: 'Produto' },
    { id: 'contactos', label: 'Contactos' },
    { id: 'rodape', label: 'Rodapé' },
    { id: 'em-breve', label: 'Em Breve' },
  ]

  const sobreWhere = isEn
    ? 'Estes ecrãs não têm tradução automática — escreve aqui a versão inglesa. O texto português aparece por baixo como referência.'
    : 'Os 10 ecrãs da tua história. A ordem e o desenho mantêm-se — só mudas as palavras.'

  const hiwWhere = isEn
    ? 'Os campos vêm preenchidos com o texto português — traduz por cima. Podes acrescentar ou remover passos.'
    : 'Explica o processo de compra. Podes acrescentar ou remover passos — a linha do tempo ajusta-se sozinha.'

  return (
    <div className="max-w-2xl pb-24">

      {/* Language tabs + save, pinned so both stay reachable */}
      <div className="sticky top-0 z-20 bg-[#F4F4F4] pt-1 pb-3">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-gray-200">
          <div className="flex gap-1">
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setTab(l)}
              aria-current={tab === l ? 'true' : undefined}
              className={`px-5 py-2.5 text-[13px] font-semibold border-b-2 -mb-px transition-colors ${
                tab === l
                  ? 'border-[#0D0D0D] text-[#0D0D0D]'
                  : 'border-transparent text-gray-500 hover:text-[#0D0D0D]'
              }`}
            >
              {TAB_LABELS[l]}
            </button>
          ))}
          </div>

          <div className="flex items-center gap-3 pb-2">
            {dirty && (
              <span className="text-[13px] text-amber-700">Alterações por guardar</span>
            )}
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-[#0D0D0D] text-white hover:bg-[#5C4030] tracking-widest uppercase text-xs font-medium rounded-sm h-9 px-6"
            >
              {saving ? 'A guardar...' : 'Guardar'}
            </Button>
          </div>
        </div>
      </div>

      <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm mb-6 space-y-1.5">
        <p className="text-[13px] text-amber-800 leading-relaxed">
          Se deixares um campo <strong>vazio</strong>, volta a aparecer o texto original.
          Por baixo de cada campo podes ver qual é esse texto.
        </p>
        <p className="text-[13px] text-amber-800 leading-relaxed">
          As duas versões são guardadas ao mesmo tempo — podes mudar de separador sem
          perder o que escreveste.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-10 pb-6 border-b border-gray-200">
        {jumpLinks.map((l) => (
          <a
            key={l.id}
            href={`#${l.id}`}
            className="text-[11px] font-semibold tracking-wide uppercase border border-gray-200 text-gray-500 px-3 py-1.5 rounded-sm hover:border-[#0D0D0D] hover:text-[#0D0D0D] transition-colors"
          >
            {l.label}
          </a>
        ))}
      </div>

      <div className="space-y-12">

        <Section
          id="menu"
          number={1}
          title="Nomes das Páginas"
          where="Como cada página aparece no menu do topo e no rodapé."
        >
          <Field label="Loja" value={current.navShop ?? ''} onChange={(v) => set('navShop', v)} original={d.nav.shop} />
          <Field label="Sobre" value={current.navAbout ?? ''} onChange={(v) => set('navAbout', v)} original={d.nav.about} />
          <Field label="Como Funciona" value={current.navHowItWorks ?? ''} onChange={(v) => set('navHowItWorks', v)} original={d.nav.howItWorks} />
          <Field label="Onde Encontrar" value={current.navWhereToFind ?? ''} onChange={(v) => set('navWhereToFind', v)} original={d.nav.whereToFind} />
          <Field label="Contactos" value={current.navContact ?? ''} onChange={(v) => set('navContact', v)} original={d.nav.contact} />
          <Field label="Favoritos" value={current.navWishlist ?? ''} onChange={(v) => set('navWishlist', v)} original={d.nav.wishlist} />
        </Section>

        <Section
          id="inicial"
          number={2}
          title="Página Inicial"
          where="Os painéis da entrada do site, e o texto por cima dos produtos."
        >
          <div className="space-y-3">
            <p className="text-[13px] font-semibold text-gray-700">Painéis da entrada</p>
            <p className="text-xs text-gray-500">
              Cada painel é uma fotografia, uma cor de fundo e um texto. Passam sozinhos,
              de cima a baixo pela ordem desta lista. Se não juntar nenhum, aparece o
              painel que o site já traz.
            </p>

            {(current.hero ?? []).map((slide, i) => (
              <div key={i} className="border border-gray-200 rounded-sm p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-gray-600 tabular-nums">
                    Painel {String(i + 1).padStart(2, '0')}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeHeroSlide(i)}
                    aria-label="Remover painel"
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="flex gap-3 items-start">
                  {slide.image ? (
                    <div className="relative w-28 h-20 rounded-sm overflow-hidden bg-gray-100 flex-shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element -- Supabase storage URL */}
                      <img src={slide.image} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setHero(i, 'image', '')}
                        aria-label="Remover fotografia"
                        className="absolute top-0 right-0 w-5 h-5 bg-[#0D0D0D] text-white flex items-center justify-center"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  ) : (
                    <label className="w-28 h-20 bg-gray-50 border-2 border-dashed border-gray-400 rounded-sm flex flex-col items-center justify-center cursor-pointer hover:border-[#0D0D0D] transition-colors flex-shrink-0">
                      <Upload size={14} className="text-gray-500" />
                      <span className="text-[10px] text-gray-500 mt-0.5">
                        {heroUploading === i ? '...' : 'Fotografia'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => uploadHeroImage(i, e)}
                      />
                    </label>
                  )}

                  {/* A colour she picks, never a code she types. */}
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-600">
                      Cor do fundo
                    </p>
                    <label className="relative block w-20 h-9 rounded-sm border border-gray-300 overflow-hidden cursor-pointer">
                      <span
                        className="block w-full h-full"
                        style={{ backgroundColor: slide.accent || '#8A9A6B' }}
                      />
                      <input
                        type="color"
                        value={slide.accent || '#8A9A6B'}
                        onChange={(e) => setHero(i, 'accent', e.target.value)}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        aria-label="Cor do fundo do painel"
                      />
                    </label>
                  </div>
                </div>

                <Input
                  value={slide.eyebrow ?? ''}
                  onChange={(e) => setHero(i, 'eyebrow', e.target.value)}
                  placeholder="Linha pequena (ex. Porto · Artesanal · Upcycling)"
                  className={`${inputClass} h-9 text-xs`}
                />
                <Textarea
                  value={slide.body ?? ''}
                  onChange={(e) => setHero(i, 'body', e.target.value)}
                  placeholder="Texto do painel"
                  rows={2}
                  className={`${inputClass} text-xs resize-none`}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={slide.ctaLabel ?? ''}
                    onChange={(e) => setHero(i, 'ctaLabel', e.target.value)}
                    placeholder="Texto do link (opcional)"
                    className={`${inputClass} h-9 text-xs`}
                  />
                  <Input
                    value={slide.ctaHref ?? ''}
                    onChange={(e) => setHero(i, 'ctaHref', e.target.value)}
                    placeholder="/products"
                    className={`${inputClass} h-9 text-xs font-mono`}
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addHeroSlide}
              className="inline-flex items-center gap-1.5 text-[13px] text-gray-600 hover:text-[#0D0D0D] transition-colors"
            >
              <Plus size={14} /> Juntar painel
            </button>
          </div>

          <Field
            label="Linha pequena (por cima do logótipo)"
            value={current.heroEyebrow ?? ''}
            onChange={(v) => set('heroEyebrow', v)}
            original={d.home.eyebrow}
          />
          <Field
            label="Frase — 1.ª linha"
            value={current.heroTagline ?? ''}
            onChange={(v) => set('heroTagline', v)}
            original={d.home.tagline}
            rows={2}
            help={ENTER_HELP}
          />
          <Field
            label="Frase — 2.ª linha"
            value={current.heroTaglineSecond ?? ''}
            onChange={(v) => set('heroTaglineSecond', v)}
            original={d.home.taglineSecond}
            rows={3}
            help={ENTER_HELP}
          />
        </Section>

        <Section id="sobre" number={3} title="Página &ldquo;Sobre&rdquo;" where={sobreWhere}>
          {ABOUT_SLIDES.map((slide) => {
            const original = SECTIONS.find((s) => s.id === slide.id)
            if (!original) return null
            const slideCopy = current.about?.[slide.id] ?? {}

            return (
              <div
                key={slide.id}
                className="p-4 bg-white border border-gray-200 rounded-sm space-y-4"
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">
                    {slide.name}
                  </p>
                  {slide.hint && <p className="text-xs text-gray-500 mt-0.5">{slide.hint}</p>}
                </div>

                {original.label != null && (
                  <Field
                    label="Etiqueta"
                    value={slideCopy.label ?? ''}
                    onChange={(v) => setAbout(slide.id, 'label', v)}
                    original={original.label}
                    originalLabel={refLabel}
                  />
                )}
                <Field
                  label="Título"
                  value={slideCopy.title ?? ''}
                  onChange={(v) => setAbout(slide.id, 'title', v)}
                  original={original.title}
                  originalLabel={refLabel}
                  rows={2}
                  help={ENTER_HELP}
                />
                {original.body != null && (
                  <Field
                    label="Texto"
                    value={slideCopy.body ?? ''}
                    onChange={(v) => setAbout(slide.id, 'body', v)}
                    original={original.body}
                    originalLabel={refLabel}
                    rows={4}
                  />
                )}

                {original.cards && original.cards.length > 0 && (
                  <div className="space-y-3 pt-1">
                    <p className="text-[13px] font-semibold text-gray-700">
                      Cartões ({original.cards.length})
                    </p>
                    {original.cards.map((card, i) => (
                      <div
                        key={i}
                        className="p-3 bg-gray-50 border border-gray-200 rounded-sm space-y-3"
                      >
                        <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">
                          Cartão {i + 1}
                        </p>
                        <Field
                          label="Título"
                          value={slideCopy.cards?.[i]?.title ?? ''}
                          onChange={(v) =>
                            setAboutCard(slide.id, i, 'title', v, original.cards!.length)
                          }
                          original={card.title}
                          originalLabel={refLabel}
                        />
                        <Field
                          label="Texto"
                          value={slideCopy.cards?.[i]?.body ?? ''}
                          onChange={(v) =>
                            setAboutCard(slide.id, i, 'body', v, original.cards!.length)
                          }
                          original={card.body}
                          originalLabel={refLabel}
                          rows={3}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {original.images && original.images.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-[13px] font-semibold text-gray-700">
                      Fotografias
                    </p>
                    <p className="text-xs text-gray-500">
                      Esta secção mostra {original.images.length}{' '}
                      {original.images.length === 1 ? 'fotografia' : 'fotografias'}. Enquanto
                      não juntar as suas, aparecem imagens temporárias.
                    </p>
                    <div className="space-y-3">
                      {(slideCopy.images ?? []).map((src, i) => (
                        <div key={src} className="flex gap-3 items-start">
                          <div className="relative w-20 h-20 rounded-sm overflow-hidden bg-gray-100 flex-shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element -- Supabase storage URL */}
                            <img src={src} alt="" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              aria-label="Remover fotografia"
                              onClick={() => removeAboutPhoto(slide.id, i)}
                              className="absolute top-0 right-0 w-5 h-5 bg-[#0D0D0D] text-white flex items-center justify-center"
                            >
                              <X size={10} />
                            </button>
                          </div>

                          {/* The legend the site prints under this photograph:
                              a small title and a line or two beneath it. Both
                              optional - leave them empty and the photograph
                              shows on its own. */}
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <Input
                              value={slideCopy.captions?.[i]?.title ?? ''}
                              onChange={(e) => setAboutCaption(slide.id, i, 'title', e.target.value)}
                              placeholder="Título da imagem (opcional)"
                              className={`${inputClass} h-8 text-xs`}
                            />
                            <Textarea
                              value={slideCopy.captions?.[i]?.body ?? ''}
                              onChange={(e) => setAboutCaption(slide.id, i, 'body', e.target.value)}
                              placeholder="Descrição da imagem (opcional)"
                              rows={2}
                              className={`${inputClass} text-xs resize-none`}
                            />
                          </div>
                        </div>
                      ))}

                      <label className="w-full h-16 bg-gray-50 border-2 border-dashed border-gray-400 rounded-sm flex items-center justify-center gap-2 cursor-pointer hover:border-[#0D0D0D] transition-colors">
                        <Upload size={14} className="text-gray-500" />
                        <span className="text-xs text-gray-600">
                          {uploadingId === slide.id ? 'A carregar...' : 'Juntar fotografia'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => uploadAboutPhotos(slide.id, slideCopy.images ?? [], e)}
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </Section>

        <Section
          id="como-funciona"
          number={4}
          title="Página &ldquo;Como Funciona&rdquo;"
          where={hiwWhere}
        >
          <Field
            label="Linha pequena (topo)"
            value={h.eyebrow}
            onChange={(v) => patchHiw({ eyebrow: v })}
            original={HOW_IT_WORKS_DEFAULTS.eyebrow}
            originalLabel={refLabel}
          />
          <Field
            label="Título da página"
            value={h.title}
            onChange={(v) => patchHiw({ title: v })}
            original={HOW_IT_WORKS_DEFAULTS.title}
            originalLabel={refLabel}
          />
          <Field
            label="Introdução"
            value={h.intro}
            onChange={(v) => patchHiw({ intro: v })}
            original={HOW_IT_WORKS_DEFAULTS.intro}
            originalLabel={refLabel}
            rows={3}
          />

          <div className="space-y-3">
            <p className="text-[13px] font-semibold text-gray-700">
              Passos ({h.steps.length})
            </p>

            {h.steps.map((step, i) => (
              <div
                key={i}
                className="p-4 bg-white border border-gray-200 rounded-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">
                    Passo {String(i + 1).padStart(2, '0')}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveStep(i, -1)}
                      disabled={i === 0}
                      aria-label="Mover para cima"
                      className="text-gray-500 hover:text-[#0D0D0D] disabled:opacity-30 transition-colors p-1"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStep(i, 1)}
                      disabled={i === h.steps.length - 1}
                      aria-label="Mover para baixo"
                      className="text-gray-500 hover:text-[#0D0D0D] disabled:opacity-30 transition-colors p-1"
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStep(i)}
                      aria-label={`Eliminar passo ${i + 1}`}
                      className="text-gray-500 hover:text-red-500 transition-colors p-1 ml-1"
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
              className="flex items-center gap-2 px-4 h-9 bg-[#0D0D0D] text-white text-[11px] font-semibold tracking-wide uppercase hover:bg-[#5C4030] transition-colors rounded-sm"
            >
              <Plus size={12} /> Acrescentar Passo
            </button>
          </div>

          <Field
            label="Caixa final — título"
            value={h.closingTitle}
            onChange={(v) => patchHiw({ closingTitle: v })}
            original={HOW_IT_WORKS_DEFAULTS.closingTitle}
            originalLabel={refLabel}
          />
          <Field
            label="Caixa final — texto"
            value={h.closing}
            onChange={(v) => patchHiw({ closing: v })}
            original={HOW_IT_WORKS_DEFAULTS.closing}
            originalLabel={refLabel}
            rows={3}
          />
          <Field
            label="Botão no fim da página"
            value={h.cta}
            onChange={(v) => patchHiw({ cta: v })}
            original={HOW_IT_WORKS_DEFAULTS.cta}
            originalLabel={refLabel}
          />
        </Section>

        <Section
          id="produto"
          number={5}
          title="Página de Produto"
          where="A nota que aparece por baixo do botão de compra, em todos os produtos."
        >
          <Field
            label="Nota artesanal"
            value={current.productNote ?? ''}
            onChange={(v) => set('productNote', v)}
            original={d.product.craftNote}
            rows={3}
            help={ENTER_HELP}
          />
        </Section>

        <Section
          id="contactos"
          number={6}
          title="Contactos"
          where="Ao lado do formulário de contacto."
        >
          <Field
            label="Tempo de resposta"
            value={current.contactReply ?? ''}
            onChange={(v) => set('contactReply', v)}
            original={d.contact.replyTime}
          />
        </Section>

        <Section
          id="rodape"
          number={7}
          title="Rodapé"
          where="No fundo de todas as páginas do site."
        >
          <Field
            label="Descrição do atelier"
            value={current.footerTagline ?? ''}
            onChange={(v) => set('footerTagline', v)}
            original={d.footer.tagline}
            rows={3}
            help={ENTER_HELP}
          />
        </Section>

        <Section
          id="em-breve"
          number={8}
          title="Ecrã &ldquo;Em Breve&rdquo;"
          where='Só aparece quando pões o site em modo "Em breve", nas Definições.'
        >
          <Field
            label="Título"
            value={current.comingSoonTitle ?? ''}
            onChange={(v) => set('comingSoonTitle', v)}
            original={d.comingSoon.title}
          />
          <Field
            label="Texto — 1.ª linha"
            value={current.comingSoonBody ?? ''}
            onChange={(v) => set('comingSoonBody', v)}
            original={d.comingSoon.body}
          />
          <Field
            label="Texto — 2.ª linha"
            value={current.comingSoonBodySecond ?? ''}
            onChange={(v) => set('comingSoonBodySecond', v)}
            original={d.comingSoon.bodySecond}
          />
        </Section>
      </div>

      <div className="sticky bottom-0 mt-10 bg-[#F4F4F4] border-t border-gray-200 pt-4 pb-4">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-[#0D0D0D] text-white hover:bg-[#5C4030] tracking-widest uppercase text-xs font-medium rounded-sm h-11 px-8"
        >
          {saving ? 'A guardar...' : 'Guardar Textos'}
        </Button>
        <span className="ml-3 text-[13px] text-gray-600">
          Guarda o português e o inglês de uma vez.
        </span>
      </div>
    </div>
  )
}
