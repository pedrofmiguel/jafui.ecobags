'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { slugify } from '@/lib/slug'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { X } from 'lucide-react'
import type { Tag } from '@/types'

const fieldClass = 'rounded-sm bg-white border-gray-300 h-10 text-sm text-[#0D0D0D]'

/** Why a write failed, in her words. */
function writeError(error: { code?: string; message: string }): string {
  if (/name_en/.test(error.message)) {
    return 'Falta correr a migração supabase/migrations/2026-11-24-tag-english.sql na base de dados para guardar o nome em inglês.'
  }
  if (error.code === '23505') return 'Já existe uma tag com esse nome em português.'
  return error.message
}

/**
 * One tag, its two names side by side. Saved by its own button or Enter.
 * The slug is not touched on a rename: dev and prod match tags by it.
 */
function TagRow({
  tag,
  onSaved,
  onDeleted,
}: {
  tag: Tag
  onSaved: (tag: Tag) => void
  onDeleted: (id: string) => void
}) {
  const [name, setName] = useState(tag.name)
  const [nameEn, setNameEn] = useState(tag.name_en ?? '')
  const [saving, setSaving] = useState(false)
  const savedEn = (tag.name_en ?? '').trim()
  const dirty = name.trim() !== tag.name || nameEn.trim() !== savedEn

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!dirty) return
    if (!name.trim()) {
      toast.error('A tag precisa de um nome em português.')
      return
    }
    setSaving(true)
    const changes = {
      name: name.trim(),
      // Only when it changed, so renaming in Portuguese works before the migration.
      ...(nameEn.trim() !== savedEn ? { name_en: nameEn.trim() || null } : {}),
    }
    const { data, error } = await createClient().from('tags').update(changes).eq('id', tag.id).select().single()
    setSaving(false)
    if (error) {
      toast.error(writeError(error))
      return
    }
    onSaved(data as Tag)
    setName((data as Tag).name)
    setNameEn((data as Tag).name_en ?? '')
    toast.success(`«${(data as Tag).name}» guardada`)
  }

  async function remove() {
    if (!confirm(`Eliminar a tag «${tag.name}»? Sai de todas as peças que a têm.`)) return
    const { error } = await createClient().from('tags').delete().eq('id', tag.id)
    if (error) {
      toast.error('Erro ao eliminar')
      return
    }
    onDeleted(tag.id)
    toast.success(`«${tag.name}» eliminada`)
  }

  return (
    <form
      onSubmit={save}
      className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-center bg-white border border-gray-200 rounded-sm p-3"
    >
      <label className="block">
        <span className="sm:sr-only text-[11px] text-gray-600">Português</span>
        <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="Nome em português" className={fieldClass} />
      </label>
      <label className="block">
        <span className="sm:sr-only text-[11px] text-gray-600">English</span>
        <Input
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          aria-label="Nome em inglês"
          // Empty, the English site shows the Portuguese name: said so in the box.
          placeholder={`Vazio: aparece «${tag.name}»`}
          className={`${fieldClass} ${nameEn.trim() ? '' : 'border-amber-300'}`}
        />
      </label>
      <div className="flex items-center gap-2 justify-end">
        <Button
          type="submit"
          disabled={!dirty || saving}
          className="bg-[#0D0D0D] text-white hover:bg-gray-800 tracking-widest uppercase text-[11px] font-medium rounded-sm h-10 px-4 disabled:opacity-30"
        >
          {saving ? 'A guardar...' : 'Guardar'}
        </Button>
        <button
          type="button"
          onClick={remove}
          className="h-10 w-9 flex items-center justify-center text-gray-500 hover:text-red-500 transition-colors"
          aria-label={`Eliminar ${tag.name}`}
        >
          <X size={14} />
        </button>
      </div>
    </form>
  )
}

export function TagManager({ initialTags }: { initialTags: Tag[] }) {
  const [tags, setTags] = useState<Tag[]>(initialTags)
  const [name, setName] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [loading, setLoading] = useState(false)

  const withoutEnglish = tags.filter((t) => !t.name_en?.trim()).length

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const pt = name.trim()
    const en = nameEn.trim()
    if (!pt) {
      toast.error('Escreve pelo menos o nome em português.')
      return
    }
    const slug = slugify(pt)
    if (!slug) {
      toast.error('Esse nome não é válido para uma tag.')
      return
    }
    setLoading(true)
    const { data, error } = await createClient()
      .from('tags')
      // The English name only when given, so adding works before the migration.
      .insert({ name: pt, slug, type: 'product_type', ...(en ? { name_en: en } : {}) })
      .select()
      .single()
    setLoading(false)
    if (error) {
      toast.error(writeError(error))
      return
    }
    setTags((prev) => [...prev, data as Tag])
    setName('')
    setNameEn('')
    toast.success('Tag adicionada')
  }

  return (
    <div className="max-w-2xl space-y-8">
      <p className="text-[13px] text-gray-600 leading-relaxed">
        Cada tag tem um nome em português e outro em inglês. No site em inglês aparece o nome em inglês; enquanto
        estiver vazio, aparece o português.
      </p>

      <form onSubmit={handleAdd} className="p-4 bg-white border border-gray-200 rounded-sm space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">Nova tag</p>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome em português"
            aria-label="Nome em português"
            className={fieldClass}
          />
          <Input
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Nome em inglês (opcional)"
            aria-label="Nome em inglês"
            className={fieldClass}
          />
          <Button
            type="submit"
            disabled={loading}
            className="bg-[#0D0D0D] text-white hover:bg-gray-800 tracking-widest uppercase text-xs font-medium rounded-sm h-10 px-5"
          >
            {loading ? 'A adicionar...' : 'Adicionar'}
          </Button>
        </div>
      </form>

      <div className="space-y-2">
        <div className="hidden sm:grid sm:grid-cols-[1fr_1fr_auto] gap-2 px-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">Português</p>
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">English</p>
          <span className="w-[8.5rem]" aria-hidden />
        </div>
        {tags.length === 0 && <p className="text-[13px] text-gray-600">Ainda não há tags.</p>}
        {tags.map((tag) => (
          <TagRow
            key={tag.id}
            tag={tag}
            onSaved={(saved) => setTags((prev) => prev.map((t) => (t.id === saved.id ? saved : t)))}
            onDeleted={(id) => setTags((prev) => prev.filter((t) => t.id !== id))}
          />
        ))}
        {withoutEnglish > 0 && (
          <p className="text-xs text-amber-700 pt-1">
            {withoutEnglish === 1 ? '1 tag ainda não tem' : `${withoutEnglish} tags ainda não têm`} nome em inglês
            (caixas com o contorno amarelo).
          </p>
        )}
      </div>
    </div>
  )
}
