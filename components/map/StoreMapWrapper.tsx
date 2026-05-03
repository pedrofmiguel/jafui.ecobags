'use client'

import dynamic from 'next/dynamic'
import type { StoreLocation } from '@/types'

const StoreMap = dynamic(
  () => import('./StoreMap').then((m) => m.StoreMap),
  { ssr: false, loading: () => <div className="w-full h-96 bg-[#D5C5B0] animate-pulse rounded-sm" /> }
)

export function StoreMapWrapper({ stores }: { stores: StoreLocation[] }) {
  return <StoreMap stores={stores} />
}
