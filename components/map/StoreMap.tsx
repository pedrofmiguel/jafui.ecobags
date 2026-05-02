'use client'

import { useRef, useEffect } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import type { StoreLocation } from '@/types'

interface StoreMapProps {
  stores: StoreLocation[]
}

export function StoreMap({ stores }: StoreMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [-8.6291, 41.1579], // Porto
      zoom: 12,
    })

    mapRef.current = map

    map.addControl(new mapboxgl.NavigationControl(), 'top-right')

    stores.forEach((store) => {
      const el = document.createElement('div')
      el.className = 'w-3 h-3 rounded-full bg-[#1A1A1A] border-2 border-[#C4B49C] cursor-pointer'

      const popup = new mapboxgl.Popup({ offset: 12, closeButton: false })
        .setHTML(
          `<div style="font-family:sans-serif;padding:4px 0">
            <p style="font-size:11px;font-weight:600;margin:0 0 2px;letter-spacing:0.05em">${store.name}</p>
            <p style="font-size:10px;color:#8C7D67;margin:0">${store.address}</p>
            ${store.website ? `<a href="${store.website}" target="_blank" style="font-size:10px;color:#1A1A1A;margin-top:4px;display:inline-block">Visit →</a>` : ''}
          </div>`
        )

      new mapboxgl.Marker(el)
        .setLngLat([store.lng, store.lat])
        .setPopup(popup)
        .addTo(map)
    })

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [stores])

  return <div ref={containerRef} className="w-full h-96 rounded-sm" />
}
