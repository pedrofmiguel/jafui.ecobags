import { createClient } from '@/lib/supabase/server'
import dynamic from 'next/dynamic'
import type { StoreLocation } from '@/types'
import type { Metadata } from 'next'

const StoreMap = dynamic(
  () => import('@/components/map/StoreMap').then((m) => m.StoreMap),
  { ssr: false, loading: () => <div className="w-full h-96 bg-[#D5C5B0] animate-pulse" /> }
)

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
        <>
          <StoreMap stores={stores} />

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {stores.map((store) => (
              <div
                key={store.id}
                className="p-5 bg-[#EDE5D8] border border-[#A89880]/40"
              >
                <p className="text-xs tracking-widest uppercase font-medium text-ink">
                  {store.name}
                </p>
                <p className="text-sm text-[#8C7D67] mt-1">{store.address}</p>
                {store.website && (
                  <a
                    href={store.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-ink/60 hover:text-ink mt-2 inline-block transition-colors"
                  >
                    Visit website →
                  </a>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
