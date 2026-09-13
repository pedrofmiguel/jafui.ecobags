'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Upload, X } from 'lucide-react'
import { adminInput as inputClass, adminLabel as labelClass } from '@/app/admin/adminStyles'

/** Kept at module scope: Date.now() and Math.random() trip react-hooks/purity. */
function uploadPath(file: File): string {
  const ext = file.name.split('.').pop()
  return `categories/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
}

function autoSlug(n: string) {
  return n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export function NewCategoryForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const supabase = createClient()
    const path = uploadPath(file)
    const { error } = await supabase.storage.from('product-images').upload(path, file)
    if (error) {
      toast.error(`Erro no upload da imagem: ${error.message}`)
    } else {
      const { data } = supabase.storage.from('product-images').getPublicUrl(path)
      setImage(data.publicUrl)
    }
    setUploading(false)
    // Lets the same file be chosen again after a removal.
    e.target.value = ''
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    const supabase = createClient()

    // Everything a categoria needs is derived. She is never shown a slug, a
    // price or a weight, because none of them mean anything for a container.
    const base = {
      name: name.trim(),
      description: '',
      price: 0,
      is_active: true,
      is_category: true,
      // A container by default. She can still turn this on later from
      // Produtos if the categoria is also sold in its own right.
      sells_directly: false,
      images: image ? [image] : [],
    }

    let slug = autoSlug(name) || 'categoria'
    let { data, error } = await supabase.from('products').insert({ ...base, slug }).select('id').single()

    // 23505 is a unique violation, which here means the slug is taken.
    // Retry once with a suffix rather than showing her a Postgres error.
    if (error?.code === '23505') {
      slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`
      ;({ data, error } = await supabase.from('products').insert({ ...base, slug }).select('id').single())
    }

    if (error || !data) {
      toast.error(error?.message ?? 'Não foi possível criar a categoria.')
      setSaving(false)
      return
    }

    toast.success('Categoria criada!')
    // Straight to the picker, so creating and filling are one continuous act.
    router.push(`/admin/categories/${data.id}`)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-6">
      <div className="space-y-1.5">
        <Label className={labelClass}>Nome da categoria *</Label>
        <Input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex. Coleção Hera"
          className={`${inputClass} h-11`}
        />
      </div>

      <div className="space-y-1.5">
        <Label className={labelClass}>Fotografia</Label>
        {image ? (
          <div className="relative w-full max-w-[240px] aspect-[4/3] rounded-sm overflow-hidden bg-gray-100">
            {/* eslint-disable-next-line @next/next/no-img-element -- Supabase storage URL */}
            <img src={image} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => setImage(null)}
              aria-label="Remover fotografia"
              className="absolute top-1 right-1 w-6 h-6 bg-[#0D0D0D] text-white flex items-center justify-center rounded-sm"
            >
              <X size={12} />
            </button>
          </div>
        ) : (
          <label className="cursor-pointer group block w-full max-w-[240px]">
            <div className="aspect-[4/3] bg-gray-50 border-2 border-dashed border-gray-400 group-hover:border-[#0D0D0D] rounded-sm flex flex-col items-center justify-center gap-2 transition-colors">
              <Upload size={22} className="text-gray-500 group-hover:text-[#0D0D0D] transition-colors" />
              <span className="text-[13px] text-gray-600 group-hover:text-[#0D0D0D] transition-colors">
                {uploading ? 'A carregar...' : 'Escolher fotografia'}
              </span>
            </div>
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
        )}
        <p className="text-[13px] text-gray-600">
          É a imagem que representa a categoria na loja.
        </p>
      </div>

      <Button
        type="submit"
        disabled={saving || uploading || !name.trim()}
        className="bg-[#0D0D0D] text-white hover:bg-gray-800 h-11 px-8 rounded-sm"
      >
        {saving ? 'A criar...' : 'Criar e escolher produtos'}
      </Button>
    </form>
  )
}
