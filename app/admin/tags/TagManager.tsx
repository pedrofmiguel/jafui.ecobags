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
      .insert({ name: name.trim(), slug: autoSlug(name.trim()) })
      .select()
      .single()
    if (error) {
      toast.error(error.message)
    } else {
      setTags((prev) => [...prev, data])
      setName('')
      toast.success('Tag added')
    }
    setLoading(false)
  }

  async function handleDelete(id: string, tagName: string) {
    const supabase = createClient()
    const { error } = await supabase.from('tags').delete().eq('id', id)
    if (error) {
      toast.error('Failed to delete')
    } else {
      setTags((prev) => prev.filter((t) => t.id !== id))
      toast.success(`Deleted "${tagName}"`)
    }
  }

  return (
    <div className="max-w-sm space-y-6">
      <form onSubmit={handleAdd} className="flex gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New tag name..."
          className="rounded-none bg-[#C4B49C] border-[#A89880] h-10 text-sm flex-1"
        />
        <Button
          type="submit"
          disabled={loading}
          className="bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-10 px-5"
        >
          Add
        </Button>
      </form>

      <div className="space-y-2">
        {tags.map((tag) => (
          <div key={tag.id} className="flex items-center justify-between bg-[#D5C5B0] px-4 py-2.5">
            <div>
              <p className="text-sm text-ink">{tag.name}</p>
              <p className="text-[10px] text-[#8C7D67] font-mono">{tag.slug}</p>
            </div>
            <button
              onClick={() => handleDelete(tag.id, tag.name)}
              className="text-[#8C7D67] hover:text-ink transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
