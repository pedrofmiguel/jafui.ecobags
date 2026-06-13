'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const [confirming, setConfirming] = useState(false)
  const router = useRouter()

  async function handleDelete() {
    const supabase = createClient()
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) {
      toast.error('Erro ao eliminar')
    } else {
      toast.success(`"${name}" eliminado`)
      router.refresh()
    }
    setConfirming(false)
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={handleDelete}
          className="text-[10px] tracking-widest uppercase text-red-600 hover:text-red-800 transition-colors"
        >
          Confirmar
        </button>
        <button
          onClick={() => setConfirming(false)}
          className="text-[10px] tracking-widest uppercase text-gray-400 hover:text-[#0D0D0D] transition-colors"
        >
          Cancelar
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="text-[10px] tracking-widest uppercase text-gray-300 hover:text-red-500 transition-colors"
    >
      Eliminar
    </button>
  )
}
