import { createClient } from '@/lib/supabase/server'
import { StoreLocations } from '@/components/map/StoreLocations'
import { getT } from '@/lib/i18n/server'
import type { StoreLocation } from '@/types'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Onde Encontrar — Jafui Ecobags' }
export const revalidate = 3600

export default async function WhereToFindPage() {
  const supabase = await createClient()
  const t = await getT()
  const { data } = await supabase
    .from('store_locations')
    .select('*')
    .order('name')

  const stores: StoreLocation[] = data ?? []

  return (
    <div className="bg-[#F0E8D8] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="mb-10 text-center">
          <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">
            {t.whereToFind.eyebrow}
          </p>
          <h1 className="text-4xl font-black tracking-[0.12em] uppercase text-[#0D0D0D]">
            {t.whereToFind.title}
          </h1>
        </div>

        {stores.length === 0 ? (
          <p className="text-center text-sm text-[#8C7D67] py-12">
            {t.whereToFind.empty}
          </p>
        ) : (
          <StoreLocations stores={stores} />
        )}
      </div>
    </div>
  )
}
