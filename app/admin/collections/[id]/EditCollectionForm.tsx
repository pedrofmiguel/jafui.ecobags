'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { uploadPhoto } from '@/lib/photo-upload'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Upload, X, Trash2 } from 'lucide-react'
import { adminInput as inputClass, adminLabel as labelClass } from '@/app/admin/adminStyles'
import type { Collection } from '@/types'

export function EditCollectionForm({ collection }: { collection: Collection }) {
  const router = useRouter()
  const [name, setName] = useState(collection.name)
  const [description, setDescription] = useState(collection.description ?? '')
  // The English site shows this, or the Portuguese description while it is empty.
  const [descriptionEn, setDescriptionEn] = useState(collection.description_en ?? '')
  const [image, setImage] = useState<string | null>(collection.image ?? null)
  const [isFeatured, setIsFeatured] = useState(collection.is_featured)
  const [isActive, setIsActive] = useState(collection.is_active)

  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const result = await uploadPhoto('collections', file)
    if ('error' in result) toast.error(`Erro no upload da imagem: ${result.error}`)
    else setImage(result.url)
    setUploading(false)
    // Lets the same file be chosen again after a removal.
    e.target.value = ''
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    const supabase = createClient()
    // Written only when she typed or changed it, so a project that has not
    // run migrations/2026-11-30-collection-description-english.sql still
    // saves the rest.
    const descriptionEnChanged = descriptionEn.trim() !== (collection.description_en ?? '').trim()
    const { error } = await supabase
      .from('collections')
      .update({
        name: name.trim(),
        description: description.trim() || null,
        ...(descriptionEnChanged ? { description_en: descriptionEn.trim() || null } : {}),
        image,
        is_featured: isFeatured,
        is_active: isActive,
      })
      .eq('id', collection.id)

    setSaving(false)
    if (error) {
      toast.error(
        /description_en/i.test(error.message)
          ? 'Não foi possível guardar a descrição em inglês: falta correr a migração supabase/migrations/2026-11-30-collection-description-english.sql.'
          : error.message
      )
      return
    }
    toast.success('Guardado!')
    router.refresh()
  }

  async function handleDelete() {
    setDeleting(true)
    const supabase = createClient()
    const { error } = await supabase.from('collections').delete().eq('id', collection.id)
    if (error) {
      toast.error(error.message)
      setDeleting(false)
      return
    }
    toast.success('Coleção eliminada')
    router.push('/admin/collections')
    router.refresh()
  }

  return (
    <div className="mb-12 border border-gray-300 rounded-sm bg-white p-5">
      <form onSubmit={handleSave} className="max-w-lg space-y-5">
        <div className="space-y-1.5">
          <Label className={labelClass}>Fotografia</Label>
          {image ? (
            <div className="relative w-full max-w-[220px] aspect-[4/3] rounded-sm overflow-hidden bg-gray-100">
              <Image src={image} alt="" fill sizes="220px" className="object-cover" />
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
            <label className="cursor-pointer group block w-full max-w-[220px]">
              <div className="aspect-[4/3] bg-gray-50 border-2 border-dashed border-gray-400 group-hover:border-[#0D0D0D] rounded-sm flex flex-col items-center justify-center gap-2 transition-colors">
                <Upload size={20} className="text-gray-500 group-hover:text-[#0D0D0D] transition-colors" />
                <span className="text-[13px] text-gray-600 group-hover:text-[#0D0D0D] transition-colors">
                  {uploading ? 'A carregar...' : 'Escolher fotografia'}
                </span>
              </div>
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          )}
        </div>

        <div className="space-y-1.5">
          <Label className={labelClass}>Nome *</Label>
          <Input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`${inputClass} h-11`}
          />
        </div>

        <div className="space-y-1.5">
          <Label className={labelClass}>Descrição</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className={`${inputClass} resize-none`}
          />
          <p className="text-[13px] text-gray-600">
            Aparece por baixo do nome, na Loja, na página inicial e na página da coleção.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label className={labelClass}>Descrição em inglês</Label>
          <Textarea
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            rows={3}
            className={`${inputClass} resize-none ${description.trim() && !descriptionEn.trim() ? 'border-amber-400' : ''}`}
          />
          <p className="text-[13px] text-gray-600">
            O que aparece no site em inglês. Vazio, aparece a descrição em português.
          </p>
        </div>

        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm text-[#0D0D0D] cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#0D0D0D]"
            />
            Ativa (visível na loja)
          </label>

          <div>
            <label className="flex items-center gap-2 text-sm text-[#0D0D0D] cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-[#0D0D0D]"
              />
              Destaque na página inicial
            </label>
            <p className="text-[13px] text-gray-600 mt-1">
              A página inicial mostra apenas o que está em destaque. Se marcar
              coleções e não marcar nenhum produto, só aparecem coleções.
            </p>
          </div>
        </div>

        <Button
          type="submit"
          disabled={saving || uploading || !name.trim()}
          className="bg-[#0D0D0D] text-white hover:bg-gray-800 h-11 px-8 rounded-sm"
        >
          {saving ? 'A guardar...' : 'Guardar'}
        </Button>
      </form>

      {/* Separated from the form so a stray Enter can never reach it. */}
      <div className="mt-6 pt-5 border-t border-gray-200">
        {confirmingDelete ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[13px] text-gray-700">
              Eliminar <strong>{collection.name}</strong>? Os produtos não são
              apagados: apenas deixam de pertencer a esta coleção.
            </p>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="text-[13px] font-semibold text-white bg-red-600 hover:bg-red-700 px-4 py-2 rounded-sm transition-colors disabled:opacity-50"
            >
              {deleting ? 'A eliminar...' : 'Sim, eliminar'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="text-[13px] text-gray-600 hover:text-[#0D0D0D] transition-colors"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="inline-flex items-center gap-1.5 text-[13px] text-gray-600 hover:text-red-600 transition-colors"
          >
            <Trash2 size={14} aria-hidden />
            Eliminar coleção
          </button>
        )}
      </div>
    </div>
  )
}
