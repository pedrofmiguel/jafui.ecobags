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

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-4">
      <div className="space-y-1.5">
        <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Nome da Loja *</Label>
        <Input required value={name} onChange={(e) => setName(e.target.value)} className="rounded-none bg-[#C4B49C] border-[#A89880] h-10 text-sm" />
      </div>
      <div className="space-y-1.5">
        <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Morada *</Label>
        <Input required value={address} onChange={(e) => setAddress(e.target.value)} className="rounded-none bg-[#C4B49C] border-[#A89880] h-10 text-sm" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Latitude *</Label>
          <Input required type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="41.1579" className="rounded-none bg-[#C4B49C] border-[#A89880] h-10 text-sm" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Longitude *</Label>
          <Input required type="number" step="any" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="-8.6291" className="rounded-none bg-[#C4B49C] border-[#A89880] h-10 text-sm" />
        </div>
      </div>
      <p className="text-[10px] text-[#A89880]">
        Dica: clica com o botão direito num local no Google Maps → copiar coordenadas
      </p>
      <div className="space-y-1.5">
        <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Website (opcional)</Label>
        <Input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." className="rounded-none bg-[#C4B49C] border-[#A89880] h-10 text-sm" />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={loading} className="bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8">
          {loading ? 'A guardar...' : mode === 'create' ? 'Adicionar Localização' : 'Guardar Alterações'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} className="border-[#A89880] text-ink hover:bg-[#D5C5B0] tracking-widest uppercase text-xs font-light rounded-none h-11 px-6">
          Cancelar
        </Button>
      </div>
    </form>
  )
}
