'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { X } from 'lucide-react'
import type { Tag } from '@/types'

export function TagManager({ initialTags }: { initialTags: Tag[] }) {
  const [tags, setTags] = useState<Tag[]>(initialTags)
  const [name, setName] = useState('')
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
      .insert({ name: name.trim(), slug: autoSlug(name.trim()), type: 'product_type' })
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
        <Button
          type="submit"
          disabled={loading}
          className="bg-[#0D0D0D] text-white hover:bg-gray-800 tracking-widest uppercase text-xs font-medium rounded-sm h-10 px-5"
        >
          Adicionar
        </Button>
      </form>

      <div className="space-y-1.5">
        {tags.map((tag) => (
          <div key={tag.id} className="flex items-center justify-between bg-white border border-gray-200 rounded-sm px-4 py-2.5">
            <div>
              <p className="text-sm text-[#0D0D0D] font-medium">{tag.name}</p>
              <p className="text-[11px] text-gray-600 font-mono">{tag.slug}</p>
            </div>
            <button
              onClick={() => handleDelete(tag.id, tag.name)}
              className="text-gray-500 hover:text-red-500 transition-colors"
              aria-label={"Eliminar " + tag.name}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
