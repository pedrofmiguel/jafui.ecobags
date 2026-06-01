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
      <h1 className="text-2xl font-light tracking-[0.1em] uppercase text-ink mb-8">
        Editar: {store.name}
      </h1>
      <StoreForm store={store} mode="edit" />
    </div>
  )
}
