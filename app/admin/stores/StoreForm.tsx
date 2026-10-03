'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { adminInput, adminLabel } from '../adminStyles'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { mapsUrl } from '@/lib/maps'
import type { StoreLocation } from '@/types'

interface StoreFormProps {
  store?: StoreLocation
  mode: 'create' | 'edit'
}

export function StoreForm({ store, mode }: StoreFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState(store?.name ?? '')
  const [address, setAddress] = useState(store?.address ?? '')
  const [mapsQuery, setMapsQuery] = useState(store?.maps_query ?? '')
  const [website, setWebsite] = useState(store?.website ?? '')

  // What the row will actually link to, shown back to her before she saves.
  const preview = mapsUrl({ maps_query: mapsQuery, name, address })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    // lat and lng are left alone. They are optional now, and a row that
    // already has real coordinates should keep them.
    const data = {
      name,
      address,
      maps_query: mapsQuery.trim() || null,
      website: website || null,
    }
    const { error } = mode === 'create'
      ? await supabase.from('store_locations').insert(data)
      : await supabase.from('store_locations').update(data).eq('id', store!.id)

    if (error) {
      toast.error(error.message)
    } else {
      toast.success(mode === 'create' ? 'Localização adicionada!' : 'Localização atualizada!')
      router.push('/admin/stores')
      router.refresh()
    }
    setLoading(false)
  }

  const inputClass = `${adminInput} h-10`
  const labelClass = adminLabel

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-4">
      <div className="space-y-1.5">
        <Label className={labelClass}>Nome da Loja *</Label>
        <Input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </div>
      <div className="space-y-1.5">
        <Label className={labelClass}>Morada *</Label>
        <Input required value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} />
      </div>
      <div className="space-y-1.5">
        <Label className={labelClass}>Nome no Google Maps</Label>
        <Input
          value={mapsQuery}
          onChange={(e) => setMapsQuery(e.target.value)}
          placeholder="Ex. Mercado da Alegria, Porto"
          className={inputClass}
        />
        <p className="text-[13px] text-gray-600">
          Escreva o nome tal como o procuraria no Google Maps. É isto que abre
          quando alguém clica na localização no site. Se deixar vazio, usamos o
          nome e a morada acima.
        </p>
        {preview && (
          <a
            href={preview}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-[13px] text-[#0D0D0D] underline underline-offset-4 hover:no-underline"
          >
            Experimentar este link →
          </a>
        )}
      </div>
      <div className="space-y-1.5">
        <Label className={labelClass}>Website (opcional)</Label>
        <Input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." className={inputClass} />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={loading} className="bg-[#0D0D0D] text-white hover:bg-gray-800 tracking-widest uppercase text-xs font-medium rounded-sm h-11 px-8">
          {loading ? 'A guardar...' : mode === 'create' ? 'Adicionar Localização' : 'Guardar Alterações'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} className="border-gray-300 text-[#0D0D0D] hover:bg-gray-50 tracking-widest uppercase text-xs font-medium rounded-sm h-11 px-6">
          Cancelar
        </Button>
      </div>
    </form>
  )
}
