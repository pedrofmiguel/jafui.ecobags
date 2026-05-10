import { createClient } from '@/lib/supabase/server'
import { StoreLocations } from '@/components/map/StoreLocations'
import type { StoreLocation } from '@/types'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Where to Find — Jafui Ecobags' }
export const revalidate = 3600

export default async function WhereToFindPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('store_locations')
    .select('*')
    .order('name')

  const stores: StoreLocation[] = data ?? []

  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <div className="mb-10 text-center">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">
          Find us in person
        </p>
        <h1 className="text-4xl font-light tracking-[0.15em] uppercase text-ink">
          Where to Find
        </h1>
      </div>

      {stores.length === 0 ? (
        <p className="text-center text-sm text-[#8C7D67] py-12">
          No store locations yet — check back soon.
        </p>
      ) : (
          <StoreLocations stores={stores} />
      )}
    </div>
  )
}
