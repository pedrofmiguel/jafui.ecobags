'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import type { StoreLocation } from '@/types'

const StoreMap = dynamic(
  () => import('./StoreMap').then((m) => m.StoreMap),
  { ssr: false, loading: () => <div className="w-full h-96 bg-[#D5C5B0] animate-pulse rounded-sm" /> }
)

export function StoreLocations({ stores }: { stores: StoreLocation[] }) {
  const [activeStore, setActiveStore] = useState<StoreLocation | null>(null)

  return (
    <>
      <StoreMap
        stores={stores}
        activeStore={activeStore}
        onMarkerClick={setActiveStore}
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {stores.map((store) => {
          const isActive = activeStore?.id === store.id
          return (
            <button
              key={store.id}
              onClick={() => setActiveStore(store)}
              className={`p-5 text-left border transition-colors duration-200 ${
                isActive
                  ? 'bg-ink border-ink'
                  : 'bg-[#EDE5D8] border-[#A89880]/40 hover:border-ink hover:bg-[#D5C5B0]'
              }`}
            >
              <p className={`text-xs tracking-widest uppercase font-medium ${isActive ? 'text-[#F7F3EE]' : 'text-ink'}`}>
                {store.name}
              </p>
              <p className={`text-sm mt-1 ${isActive ? 'text-[#C4B49C]' : 'text-[#8C7D67]'}`}>
                {store.address}
              </p>
              {store.website && (
                <a
                  href={store.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className={`text-xs mt-2 inline-block transition-colors ${isActive ? 'text-[#C4B49C] hover:text-[#F7F3EE]' : 'text-ink/60 hover:text-ink'}`}
                >
                  Visitar website →
                </a>
              )}
            </button>
          )
        })}
      </div>
    </>
  )
}
