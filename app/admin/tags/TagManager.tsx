'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { X } from 'lucide-react'
import type { Tag, TagType } from '@/types'

export const TAG_TYPE_LABELS: Record<TagType, string> = {
  collection: 'Coleção',
  product_type: 'Tipo de Produto',
}

export function TagManager({ initialTags }: { initialTags: Tag[] }) {
  const [tags, setTags] = useState<Tag[]>(initialTags)
  const [name, setName] = useState('')
  const [type, setType] = useState<TagType>('product_type')
  const [loading, setLoading] = useState(false)

  function autoSlug(n: string) {
    return n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('tags')
      .insert({ name: name.trim(), slug: autoSlug(name.trim()), type })
      .select()
      .single()
    if (error) {
      toast.error(error.message)
    } else {
      setTags((prev) => [...prev, data])
      setName('')
      toast.success('Tag adicionada')
    }
    setLoading(false)
  }

  async function handleDelete(id: string, tagName: string) {
    const supabase = createClient()
    const { error } = await supabase.from('tags').delete().eq('id', id)
    if (error) {
      toast.error('Erro ao eliminar')
    } else {
      setTags((prev) => prev.filter((t) => t.id !== id))
      toast.success(`"${tagName}" eliminada`)
    }
  }

  return (
    <div className="max-w-sm space-y-6">
      <form onSubmit={handleAdd} className="flex flex-wrap gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome da tag..."
          className="rounded-sm bg-white border-gray-300 h-10 text-sm flex-1 min-w-40 text-[#0D0D0D]"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value as TagType)}
          aria-label="Tipo de tag"
          className="h-10 px-2 text-sm bg-white border border-gray-300 text-[#0D0D0D] rounded-sm"
        >
          <option value="product_type">{TAG_TYPE_LABELS.product_type}</option>
          <option value="collection">{TAG_TYPE_LABELS.collection}</option>
        </select>
        <Button
          type="submit"
          disabled={loading}
          className="bg-[#0D0D0D] text-white hover:bg-gray-800 tracking-widest uppercase text-xs font-medium rounded-sm h-10 px-5"
        >
          Adicionar
        </Button>
      </form>

      <div className="space-y-5">
        {(['collection', 'product_type'] as TagType[]).map((group) => {
          const inGroup = tags.filter((t) => (t.type ?? 'product_type') === group)
          if (inGroup.length === 0) return null
          return (
            <div key={group} className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">
                {TAG_TYPE_LABELS[group]} ({inGroup.length})
              </p>
              {inGroup.map((tag) => (
          <div key={tag.id} className="flex items-center justify-between bg-white border border-gray-200 rounded-sm px-4 py-2.5">
            <div>
              <p className="text-sm text-[#0D0D0D] font-medium">{tag.name}</p>
              <p className="text-[11px] text-gray-600 font-mono">{tag.slug}</p>
            </div>
            <button
              onClick={() => handleDelete(tag.id, tag.name)}
              className="text-gray-500 hover:text-red-500 transition-colors"
            >
              <X size={14} />
            </button>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
