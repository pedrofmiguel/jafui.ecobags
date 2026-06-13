import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { StoreForm } from '../StoreForm'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditStorePage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: store } = await supabase
    .from('store_locations')
    .select('*')
    .eq('id', id)
    .single()

  if (!store) notFound()

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-8">
        Editar: {store.name}
      </h1>
      <StoreForm store={store} mode="edit" />
    </div>
  )
}
