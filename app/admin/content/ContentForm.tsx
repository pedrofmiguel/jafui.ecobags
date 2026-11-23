'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { uploadPhoto } from '@/lib/photo-upload'
import { HERO_PIECES, STATEMENT_SLOTS, type HomePhotoPlace } from '@/lib/home-photos'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { Plus, X, Upload, ChevronUp, ChevronDown, Search } from 'lucide-react'
import { SECTIONS, photoSlots } from '@/app/about/AboutContent'
import {
  ABOUT_SLIDES,
  HOW_IT_WORKS_DEFAULTS,
  textAt,
  type LocalisedCopy,
  type SiteCopy,
  type AboutSlideCopy,
  type AboutCardCopy,
  type HowItWorksStep,
} from '@/lib/copy'
import { TEXT_GROUPS, PLACEHOLDERS, type TextGroup, type TextField, type TextPart } from '@/lib/text-fields'
import { EMAIL_TEXT_DEFAULTS, type EmailText } from '@/lib/email-templates'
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

/** For the search: lower case, accents folded, so "cupao" finds "Cupão". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/** The help line under a text: its own, then what each {placeholder} in it stands for. */
function fieldHelp(field: TextField, original: string): string | undefined {
  const vars = [...new Set([...original.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].filter((v) => PLACEHOLDERS[v])
  const parts = [
    field.help,
    ...vars.map((v) => `{${v}} é trocado por ${PLACEHOLDERS[v]}: mantém-no no texto.`),
    !field.help && original.includes('\n') ? ENTER_HELP : undefined,
  ].filter(Boolean)
  return parts.length ? parts.join(' ') : undefined
}

/** A text box sized to the original: a line per line, three for anything long. */
function fieldRows(field: TextField, original: string): number | undefined {
  if (field.rows) return field.rows
  if (original.includes('\n')) return original.split('\n').length + 1
  return original.length > 70 ? 3 : undefined
}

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


const photoCount = (n: number) => `${n} ${n === 1 ? 'fotografia' : 'fotografias'}`

/** What a Sobre section does with photographs, in her terms. */
function photoHelp(photos: { slots: number; max?: number }, perPiece: boolean): string {
  if (perPiece) {
    return 'Uma fotografia por peça, pela ordem da lista: a 1.ª que juntares fica na peça 1, a 2.ª na peça 2, e assim por diante. Até lá, cada peça mostra a fotografia de exemplo do design, ou um espaço cinzento onde não há.'
  }
  const fit =
    photos.max !== undefined
      ? `Esta secção tem lugar para ${photoCount(photos.max)}.`
      : `Esta secção foi desenhada para ${photoCount(photos.slots)}, mas podes juntar mais.`
  return `${fit} Enquanto não juntares nenhuma, aparecem espaços cinzentos no lugar delas.`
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
  productTypes,
  oldEmailColumns,
}: {
  initialCopy: LocalisedCopy
  initialHowItWorks: Record<Locale, ResolvedHowItWorks>
  defaults: Record<Locale, Dictionary>
  /** The Loja's Tipos de Produto, for the O Que Criamos links. */
  productTypes: { id: string; name: string }[]
  /**
   * The old subject and message columns that still hold something. Their
   * text was folded into the copy when the page opened, so saving empties
   * them, and each email text is kept in one place.
   */
  oldEmailColumns: string[]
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

  const [search, setSearch] = useState('')

  /**
   * One interface text. A shared one (the socials, the emails) is the same in
   * both languages, so it lives on the Portuguese slice whichever tab is open.
   */
  function setText(key: string, value: string, shared: boolean) {
    setDirty(true)
    const l: Locale = shared ? 'pt' : tab
    setCopy((prev) => ({ ...prev, [l]: { ...prev[l], text: { ...prev[l]?.text, [key]: value } } }))
  }

  function textOriginal(group: TextGroup, field: TextField): string {
    if (group.scope === 'email') return EMAIL_TEXT_DEFAULTS[field.key.slice('email.'.length) as keyof EmailText] ?? ''
    return textAt(group.scope === 'shared' ? defaults.pt : d, field.key) ?? ''
  }

  function textValue(group: TextGroup, field: TextField): string {
    return (group.scope ? copy.pt : current)?.text?.[field.key] ?? ''
  }

  /** O Que Criamos: one piece's name, by position, in the open tab's language. */
  function setAboutItem(id: string, index: number, value: string, total: number) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev[tab] ?? {}
      const slide = slice.about?.[id] ?? {}
      const items = Array.from({ length: total }, (_, i) => slide.items?.[i] ?? '')
      items[index] = value
      return {
        ...prev,
        [tab]: { ...slice, about: { ...slice.about, [id]: { ...slide, items } } },
      }
    })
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

  // Photographs are the same in both languages, so they always live on the
  // Portuguese slice, whichever tab is open. Captions are text and belong to
  // the tab, index-matched to the photographs.

  function addAboutPhotos(id: string, urls: string[]) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev.pt ?? {}
      const slide = slice.about?.[id] ?? {}
      return {
        ...prev,
        pt: {
          ...slice,
          about: { ...slice.about, [id]: { ...slide, images: [...(slide.images ?? []), ...urls] } },
        },
      }
    })
  }

  /**
   * Applies one positional change, a removal or a swap, to a section's
   * photographs and to its captions in every language at once, so each
   * caption stays with its photograph.
   */
  function reshapeAboutPhotos(id: string, reshape: <T>(list: T[]) => T[]) {
    setDirty(true)
    setCopy((prev) => {
      const images = prev.pt?.about?.[id]?.images ?? []
      const next = { ...prev }
      for (const l of LOCALES) {
        const slice = prev[l] ?? {}
        const slide = slice.about?.[id] ?? {}
        // Padded to the photographs first, so a swap carries a blank caption
        // along rather than leaving the next one in its place.
        const captions = reshape(images.map((_, j) => slide.captions?.[j] ?? {}))
        next[l] = {
          ...slice,
          about: {
            ...slice.about,
            [id]: l === 'pt' ? { ...slide, images: reshape(images), captions } : { ...slide, captions },
          },
        }
      }
      return next
    })
  }

  function removeAboutPhoto(id: string, index: number) {
    reshapeAboutPhotos(id, (list) => list.filter((_, j) => j !== index))
  }

  function moveAboutPhoto(id: string, index: number, direction: -1 | 1) {
    reshapeAboutPhotos(id, (list) => {
      const target = index + direction
      if (target < 0 || target >= list.length) return list
      const next = [...list]
      const swap = next[index]
      next[index] = next[target]
      next[target] = swap
      return next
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

  /**
   * One of the front page's photographs, or null to go back to its colour
   * block. Shared by both languages, so on the Portuguese slice.
   */
  function setHomePhoto(kind: 'hero' | 'slots', id: string, url: string | null) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev.pt ?? {}
      const home = slice.home ?? {}
      const places = { ...home[kind] }
      if (url) places[id] = url
      else delete places[id]
      return { ...prev, pt: { ...slice, home: { ...home, [kind]: places } } }
    })
  }

  async function uploadHomePhoto(kind: 'hero' | 'slots', id: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingId(`${kind}:${id}`)
    const result = await uploadPhoto('home', file)
    if ('error' in result) toast.error(`Erro no upload: ${result.error}`)
    else setHomePhoto(kind, id, result.url)
    setUploadingId(null)
    // Lets the same file be chosen again after a removal.
    e.target.value = ''
  }

  function renderHomePlace(kind: 'hero' | 'slots', place: HomePhotoPlace) {
    const url = copy.pt?.home?.[kind]?.[place.id]
    const busy = uploadingId === `${kind}:${place.id}`
    return (
      <div key={place.id} className="flex gap-4 items-start">
        <div
          className="relative w-24 h-24 rounded-sm overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-200"
          style={url ? undefined : { background: place.color }}
        >
          {url && <Image src={url} alt="" fill sizes="96px" className="object-contain" />}
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <p className="text-sm font-semibold text-[#0D0D0D]">{place.name}</p>
          <p className="text-[13px] text-gray-600">
            {place.hint} {url ? '' : 'Sem fotografia, aparece este bloco de cor.'}
          </p>
          <div className="flex items-center gap-4 pt-1">
            <label
              className={`inline-flex items-center gap-1.5 h-9 px-4 bg-[#0D0D0D] text-white text-[11px] font-semibold tracking-wide uppercase rounded-sm transition-colors ${
                busy ? 'opacity-60' : 'cursor-pointer hover:bg-[#5C4030]'
              }`}
            >
              <Upload size={12} aria-hidden />
              {busy ? 'A carregar...' : url ? 'Trocar fotografia' : 'Escolher fotografia'}
              <input
                type="file"
                accept="image/*"
                disabled={busy}
                onChange={(e) => uploadHomePhoto(kind, place.id, e)}
                className="hidden"
              />
            </label>
            {url && (
              <button
                type="button"
                onClick={() => setHomePhoto(kind, place.id, null)}
                className="text-[13px] text-gray-600 underline hover:text-red-600 transition-colors"
              >
                Tirar a fotografia
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  /**
   * `room` is how many more the section can show, undefined when there is no
   * limit. Files past it are left out rather than uploaded to sit unseen.
   */
  async function uploadAboutPhotos(
    id: string,
    room: number | undefined,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const chosen = Array.from(e.target.files ?? [])
    if (chosen.length === 0) return
    const files = chosen.slice(0, room)
    if (files.length < chosen.length) {
      toast.message(
        room === 1
          ? 'Só havia lugar para mais uma fotografia nesta secção. Juntei a primeira.'
          : `Só havia lugar para mais ${room} fotografias nesta secção. Juntei as primeiras.`
      )
    }
    setUploadingId(id)
    const urls: string[] = []
    for (const file of files) {
      const result = await uploadPhoto('about', file)
      if ('error' in result) toast.error(`Erro no upload: ${result.error}`)
      else urls.push(result.url)
    }
    if (urls.length > 0) addAboutPhotos(id, urls)
    setUploadingId(null)
    // Lets the same file be chosen again after a removal.
    e.target.value = ''
  }

  /**
   * Ticks or unticks one Tipo de Produto for one piece of O Que Criamos.
   * Like the photographs, the links are the same in both languages, so they
   * live on the Portuguese slice whichever tab is open; padded to the list,
   * since they are matched to the pieces by position.
   */
  function toggleShopType(id: string, item: number, typeId: string, total: number) {
    setDirty(true)
    setCopy((prev) => {
      const slice = prev.pt ?? {}
      const slide = slice.about?.[id] ?? {}
      const shopTypes = Array.from({ length: total }, (_, i) => slide.shopTypes?.[i] ?? [])
      const picked = shopTypes[item]
      shopTypes[item] = picked.includes(typeId) ? picked.filter((t) => t !== typeId) : [...picked, typeId]
      return {
        ...prev,
        pt: { ...slice, about: { ...slice.about, [id]: { ...slide, shopTypes } } },
      }
    })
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
    // A text emptied back to blank means "the original", so it is not kept.
    const kept = (text?: Record<string, string>) =>
      Object.fromEntries(Object.entries(text ?? {}).filter(([, v]) => v.trim()))
    const payload: LocalisedCopy = {
      pt: { ...copy.pt, text: kept(copy.pt?.text), howItWorks: hiw.pt },
      en: { ...copy.en, text: kept(copy.en?.text), howItWorks: hiw.en },
    }

    const { error } = await supabase
      .from('site_settings')
      .update({
        copy: payload,
        ...Object.fromEntries(oldEmailColumns.map((column) => [column, null])),
        updated_at: new Date().toISOString(),
      })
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

  // ── What the search leaves showing ─────────────────────────
  // Interface texts are matched one by one, on their label, original and
  // current wording; a group whose own name matches shows whole. Sobre and
  // Como Funciona have editors of their own and show whole when anything in
  // them matches.
  const query = fold(search.trim())
  const found = (...texts: (string | undefined)[]) => !query || fold(texts.filter(Boolean).join(' ')).includes(query)

  const groups = TEXT_GROUPS.map((group) => ({
    group,
    fields: found(group.title, group.where)
      ? group.fields
      : group.fields.filter((f) => found(f.label, f.part?.title, textOriginal(group, f), textValue(group, f))),
  })).filter((g) => g.fields.length > 0)

  const showSobre = found('Sobre', JSON.stringify(SECTIONS), JSON.stringify(current.about ?? {}), textAt(d, 'home.eyebrow'))
  const showHiw = found('Como Funciona', JSON.stringify(HOW_IT_WORKS_DEFAULTS), JSON.stringify(h))
  const showHomePhotos = found(
    'Página inicial fotografias imagens quadrados',
    ...[...HERO_PIECES, ...STATEMENT_SLOTS].map((p) => `${p.name} ${p.hint}`)
  )

  // The editors in site order: the menu and the front page (its texts, then
  // its photographs), then Sobre and Como Funciona, then everything else.
  const isLeading = (g: { group: TextGroup }) => g.group.id === 'menu' || g.group.id === 'inicial'
  const leadingGroups = groups.filter(isLeading)
  const trailingGroups = groups.filter((g) => !isLeading(g))
  const order = [
    ...leadingGroups.map((g) => ({ id: g.group.id, label: g.group.title })),
    ...(showHomePhotos ? [{ id: 'inicial-fotos', label: 'Página Inicial — fotografias' }] : []),
    ...(showSobre ? [{ id: 'sobre', label: 'Sobre' }] : []),
    ...(showHiw ? [{ id: 'como-funciona', label: 'Como Funciona' }] : []),
    ...trailingGroups.map((g) => ({ id: g.group.id, label: g.group.title })),
  ]
  const number = (id: string) => order.findIndex((o) => o.id === id) + 1

  function renderGroup({ group, fields }: { group: TextGroup; fields: TextField[] }) {
    const shared = group.scope !== undefined
    const where =
      group.scope === 'shared'
        ? `${group.where} Iguais nas duas línguas: o que mudares aqui muda nos dois separadores.`
        : group.where

    const renderField = (field: TextField) => {
      const original = textOriginal(group, field)
      return (
        <Field
          key={field.key}
          label={field.label}
          value={textValue(group, field)}
          onChange={(v) => setText(field.key, v, shared)}
          original={original}
          rows={fieldRows(field, original)}
          help={fieldHelp(field, original)}
        />
      )
    }

    // Fields of one part (one email) are boxed together, the way each Sobre
    // section is; the rest run on as before.
    const runs: { part?: TextPart; fields: TextField[] }[] = []
    for (const field of fields) {
      const last = runs[runs.length - 1]
      if (last && last.part === field.part) last.fields.push(field)
      else runs.push({ part: field.part, fields: [field] })
    }

    return (
      <Section key={group.id} id={group.id} number={number(group.id)} title={group.title} where={where}>
        {group.scope === 'email' && (
          <p className="text-xs text-gray-500">
            Os emails são enviados sempre em português, por isso estes textos são os mesmos nos dois
            separadores. Em qualquer um deles, {'{nome}'} é trocado pelo nome do cliente e {'{numero}'}{' '}
            pelo número do pedido.
          </p>
        )}
        {runs.map(({ part, fields: partFields }) =>
          part ? (
            <div key={part.title} className="p-4 bg-white border border-gray-200 rounded-sm space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">{part.title}</p>
                {part.hint && <p className="text-xs text-gray-500 mt-0.5">{part.hint}</p>}
              </div>
              {partFields.map(renderField)}
            </div>
          ) : (
            partFields.map(renderField)
          )
        )}
      </Section>
    )
  }

  const sobreWhere = isEn
    ? 'Estes ecrãs não têm tradução automática — escreve aqui a versão inglesa. O texto português aparece por baixo como referência.'
    : `As ${ABOUT_SLIDES.length} secções da tua história. A ordem e o desenho mantêm-se — mudas as palavras e as fotografias.`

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

      <div className="relative mb-4">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Procurar um texto (por exemplo: cesto, cupão, Instagram)"
          aria-label="Procurar um texto"
          className={`${inputClass} h-10 pl-9`}
        />
      </div>

      <div className="flex flex-wrap gap-1.5 mb-10 pb-6 border-b border-gray-200">
        {order.map((l) => (
          <a
            key={l.id}
            href={`#${l.id}`}
            className="text-[11px] font-semibold tracking-wide uppercase border border-gray-200 text-gray-500 px-3 py-1.5 rounded-sm hover:border-[#0D0D0D] hover:text-[#0D0D0D] transition-colors"
          >
            {l.label}
          </a>
        ))}
        {order.length === 0 && (
          <p className="text-[13px] text-gray-600">Nenhum texto tem &ldquo;{search.trim()}&rdquo;.</p>
        )}
      </div>

      <div className="space-y-12">

        {leadingGroups.map(renderGroup)}

        {showHomePhotos && (
          <Section
            id="inicial-fotos"
            number={number('inicial-fotos')}
            title="Página Inicial — fotografias"
            where="As imagens da entrada do site: as cinco peças à volta do título grande e as três dentro da frase «Já fui cortina, sofá e lençol». São as mesmas nas duas línguas. Fotografias recortadas, com o fundo transparente (PNG), ficam como peças soltas pousadas na página."
          >
            <p className="text-[13px] font-semibold text-[#0D0D0D] pt-1">À volta do título</p>
            {HERO_PIECES.map((place) => renderHomePlace('hero', place))}
            <p className="text-[13px] font-semibold text-[#0D0D0D] pt-4">Dentro da frase</p>
            {STATEMENT_SLOTS.map((place) => renderHomePlace('slots', place))}
            <p className="text-xs text-gray-500">Carrega em Guardar, em cima, para as fotografias aparecerem no site.</p>
          </Section>
        )}

        {showSobre && (
        <Section id="sobre" number={number('sobre')} title="Página &ldquo;Sobre&rdquo;" where={sobreWhere}>
          <Field
            label="Linha pequena por baixo do número da secção"
            value={current.text?.['home.eyebrow'] ?? ''}
            onChange={(v) => setText('home.eyebrow', v, false)}
            original={textAt(d, 'home.eyebrow')}
          />
          {ABOUT_SLIDES.map((slide) => {
            const original = SECTIONS.find((s) => s.id === slide.id)
            if (!original) return null
            const slideCopy = current.about?.[slide.id] ?? {}
            const photos = photoSlots(original)
            const images = copy.pt?.about?.[slide.id]?.images ?? []
            const ptCaptions = copy.pt?.about?.[slide.id]?.captions
            const room = photos?.max === undefined ? undefined : photos.max - images.length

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
                    label={original.layout === 'quote' ? 'Citação' : 'Texto'}
                    value={slideCopy.body ?? ''}
                    onChange={(v) => setAbout(slide.id, 'body', v)}
                    original={original.body}
                    originalLabel={refLabel}
                    rows={4}
                    help={original.layout === 'quote' ? `As aspas são postas sozinhas. ${ENTER_HELP}` : undefined}
                  />
                )}
                {original.stat != null && (
                  <Field
                    label="Número grande"
                    value={slideCopy.stat ?? ''}
                    onChange={(v) => setAbout(slide.id, 'stat', v)}
                    original={original.stat}
                    originalLabel={refLabel}
                  />
                )}
                {original.cite != null && (
                  <Field
                    label="Quem assina a citação"
                    value={slideCopy.cite ?? ''}
                    onChange={(v) => setAbout(slide.id, 'cite', v)}
                    original={original.cite}
                    originalLabel={refLabel}
                    help='Aparece depois de um travessão: "— Atelier Já Fui".'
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
                        {/* A card drawn without a title has no field for one. */}
                        {card.title != null && (
                          <Field
                            label="Título"
                            value={slideCopy.cards?.[i]?.title ?? ''}
                            onChange={(v) =>
                              setAboutCard(slide.id, i, 'title', v, original.cards!.length)
                            }
                            original={card.title}
                            originalLabel={refLabel}
                          />
                        )}
                        <Field
                          label="Texto"
                          value={slideCopy.cards?.[i]?.body ?? ''}
                          onChange={(v) =>
                            setAboutCard(slide.id, i, 'body', v, original.cards!.length)
                          }
                          original={card.body}
                          originalLabel={refLabel}
                          rows={card.title != null ? 3 : 6}
                          help={card.title != null ? undefined : ENTER_HELP}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {photos && (
                  <div className="space-y-2 pt-1">
                    <p className="text-[13px] font-semibold text-gray-700">
                      Fotografias
                    </p>
                    <p className="text-xs text-gray-500">
                      {photoHelp(photos, original.layout === 'catalogue')}
                      {isEn &&
                        photos.captions &&
                        ' As fotografias são as mesmas nas duas línguas; aqui só traduzes as legendas.'}
                    </p>
                    <div className="space-y-3">
                      {images.map((src, i) => (
                        <div key={src} className="flex gap-3 items-start">
                          <div className="relative w-20 h-20 rounded-sm overflow-hidden bg-gray-100 flex-shrink-0">
                            <Image src={src} alt="" fill sizes="80px" className="object-cover" />
                            <button
                              type="button"
                              aria-label={`Remover fotografia ${i + 1}`}
                              onClick={() => removeAboutPhoto(slide.id, i)}
                              className="absolute top-0 right-0 w-5 h-5 bg-[#0D0D0D] text-white flex items-center justify-center"
                            >
                              <X size={10} />
                            </button>
                          </div>

                          {/* The legend the site prints under this photograph:
                              a small title and a line or two beneath it. Both
                              optional - leave them empty and the photograph
                              shows on its own. Layouts that print no legend
                              get the piece or position instead. */}
                          <div className="flex-1 min-w-0 space-y-1.5">
                            {photos.captions ? (
                              <>
                                <Input
                                  value={slideCopy.captions?.[i]?.title ?? ''}
                                  onChange={(e) => setAboutCaption(slide.id, i, 'title', e.target.value)}
                                  placeholder={(isEn && ptCaptions?.[i]?.title) || 'Título da imagem (opcional)'}
                                  className={`${inputClass} h-8 text-xs`}
                                />
                                <Textarea
                                  value={slideCopy.captions?.[i]?.body ?? ''}
                                  onChange={(e) => setAboutCaption(slide.id, i, 'body', e.target.value)}
                                  placeholder={(isEn && ptCaptions?.[i]?.body) || 'Descrição da imagem (opcional)'}
                                  rows={2}
                                  className={`${inputClass} text-xs resize-none`}
                                />
                              </>
                            ) : (
                              <p className="text-xs text-gray-600 pt-1">
                                {original.items?.[i]
                                  ? `${i + 1}. ${original.items[i]}`
                                  : `Fotografia ${i + 1}`}
                              </p>
                            )}
                          </div>

                          {images.length > 1 && (
                            <div className="flex flex-col">
                              <button
                                type="button"
                                onClick={() => moveAboutPhoto(slide.id, i, -1)}
                                disabled={i === 0}
                                aria-label="Mover para cima"
                                className="text-gray-500 hover:text-[#0D0D0D] disabled:opacity-30 transition-colors p-1"
                              >
                                <ChevronUp size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveAboutPhoto(slide.id, i, 1)}
                                disabled={i === images.length - 1}
                                aria-label="Mover para baixo"
                                className="text-gray-500 hover:text-[#0D0D0D] disabled:opacity-30 transition-colors p-1"
                              >
                                <ChevronDown size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}

                      {room === undefined || room > 0 ? (
                        <label className="w-full h-16 bg-gray-50 border-2 border-dashed border-gray-400 rounded-sm flex items-center justify-center gap-2 cursor-pointer hover:border-[#0D0D0D] transition-colors has-[:disabled]:cursor-wait">
                          <Upload size={14} className="text-gray-500" />
                          <span className="text-xs text-gray-600">
                            {uploadingId === slide.id ? 'A carregar...' : 'Juntar fotografia'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple={room === undefined || room > 1}
                            disabled={uploadingId !== null}
                            className="hidden"
                            onChange={(e) => uploadAboutPhotos(slide.id, room, e)}
                          />
                        </label>
                      ) : (
                        <p className="text-xs text-gray-500">
                          Já tens todas as fotografias desta secção. Para trocar uma, remove-a primeiro.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {original.layout === 'catalogue' && original.items && (
                  <div className="space-y-2 pt-1">
                    <p className="text-[13px] font-semibold text-gray-700">Peças e ligação à loja</p>
                    <p className="text-xs text-gray-500">
                      O nome de cada peça, e os tipos da Loja que ela abre já filtrada. Podes marcar
                      vários tipos, por exemplo os dois tamanhos de bolsa de cintura. Uma peça sem
                      nenhum tipo marcado não leva a lado nenhum. Os tipos marcados valem para as
                      duas línguas.
                    </p>
                    {productTypes.length === 0 && (
                      <p className="text-xs text-gray-500">
                        Ainda não há Tipos de Produto para ligar. Cria-os em Produtos e volta aqui.
                      </p>
                    )}
                    <div className="space-y-2">
                        {original.items.map((item, i) => {
                          const picked = copy.pt?.about?.[slide.id]?.shopTypes?.[i] ?? []
                          return (
                            <div key={i} className="p-3 bg-gray-50 border border-gray-200 rounded-sm">
                              <Field
                                label={`Peça ${i + 1}`}
                                value={slideCopy.items?.[i] ?? ''}
                                onChange={(v) => setAboutItem(slide.id, i, v, original.items!.length)}
                                original={item}
                                originalLabel={refLabel}
                              />
                              {productTypes.length > 0 && (
                                <p className="text-[11px] text-gray-500 mt-3 mb-1.5">Abre a Loja em:</p>
                              )}
                              <div className="flex flex-wrap gap-1.5">
                                {productTypes.map((type) => {
                                  const on = picked.includes(type.id)
                                  return (
                                    <button
                                      key={type.id}
                                      type="button"
                                      aria-pressed={on}
                                      onClick={() =>
                                        toggleShopType(slide.id, i, type.id, original.items!.length)
                                      }
                                      className={`text-[11px] px-2.5 py-1 rounded-sm border transition-colors ${
                                        on
                                          ? 'bg-[#0D0D0D] border-[#0D0D0D] text-white'
                                          : 'bg-white border-gray-300 text-gray-600 hover:border-[#0D0D0D] hover:text-[#0D0D0D]'
                                      }`}
                                    >
                                      {type.name}
                                    </button>
                                  )
                                })}
                              </div>
                              {original.hrefs?.[i] && picked.length === 0 && (
                                <p className="text-[11px] text-gray-500 mt-2">
                                  Sem nenhum tipo marcado, leva à página de Contactos.
                                </p>
                              )}
                            </div>
                          )
                        })}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </Section>
        )}

        {showHiw && (
        <Section
          id="como-funciona"
          number={number('como-funciona')}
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
        )}

        {trailingGroups.map(renderGroup)}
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
