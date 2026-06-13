'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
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
  const [lat, setLat] = useState(store?.lat?.toString() ?? '')
  const [lng, setLng] = useState(store?.lng?.toString() ?? '')
  const [website, setWebsite] = useState(store?.website ?? '')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const data = {
      name,
      address,
      lat: parseFloat(lat),
      lng: parseFloat(lng),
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

  const inputClass = 'rounded-sm bg-white border-gray-300 focus:border-[#0D0D0D] h-10 text-sm text-[#0D0D0D]'
  const labelClass = 'text-[10px] tracking-widest uppercase text-gray-500'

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
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className={labelClass}>Latitude *</Label>
          <Input required type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="41.1579" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <Label className={labelClass}>Longitude *</Label>
          <Input required type="number" step="any" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="-8.6291" className={inputClass} />
        </div>
      </div>
      <p className="text-xs text-gray-400">
        Dica: clica com o botão direito num local no Google Maps → copiar coordenadas
      </p>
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
