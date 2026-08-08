'use client'

import { useRef, useEffect } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import type { StoreLocation } from '@/types'

interface StoreMapProps {
  stores: StoreLocation[]
  activeStore: StoreLocation | null
  onMarkerClick: (store: StoreLocation) => void
}

export function StoreMap({ stores, activeStore, onMarkerClick }: StoreMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map())
  const popupsRef = useRef<Map<string, mapboxgl.Popup>>(new Map())

  // Initialise map + markers once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [-8.6291, 41.1579],
      zoom: 12,
    })

    mapRef.current = map
    map.addControl(new mapboxgl.NavigationControl(), 'top-right')

    // Captured now so cleanup clears the same Maps this effect populated,
    // even if the refs have been reassigned by the time it runs.
    const markers = markersRef.current
    const popups = popupsRef.current

    stores.forEach((store) => {
      const el = document.createElement('div')
      el.className = 'w-3 h-3 rounded-full bg-[#1A1A1A] border-2 border-[#C4B49C] cursor-pointer transition-transform hover:scale-125'

      const popup = new mapboxgl.Popup({ offset: 12, closeButton: false }).setHTML(
        `<div style="font-family:sans-serif;padding:4px 0">
          <p style="font-size:11px;font-weight:600;margin:0 0 2px;letter-spacing:0.05em">${store.name}</p>
          <p style="font-size:10px;color:#8C7D67;margin:0">${store.address}</p>
          ${store.website ? `<a href="${store.website}" target="_blank" style="font-size:10px;color:#1A1A1A;margin-top:4px;display:inline-block">Visit →</a>` : ''}
        </div>`
      )

      const marker = new mapboxgl.Marker(el)
        .setLngLat([store.lng, store.lat])
        .setPopup(popup)
        .addTo(map)

      el.addEventListener('click', () => onMarkerClick(store))

      markers.set(store.id, marker)
      popups.set(store.id, popup)
    })

    return () => {
      map.remove()
      mapRef.current = null
      markers.clear()
      popups.clear()
    }
  }, [stores]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fly to active store and open its popup
  useEffect(() => {
    const map = mapRef.current
    if (!map || !activeStore) return

    map.flyTo({
      center: [activeStore.lng, activeStore.lat],
      zoom: 15,
      duration: 1000,
      essential: true,
    })

    // Close all popups then open the active one
    popupsRef.current.forEach((popup) => popup.remove())
    const activePopup = popupsRef.current.get(activeStore.id)
    if (activePopup) {
      map.once('moveend', () => activePopup.addTo(map))
    }
  }, [activeStore])

  return <div ref={containerRef} className="w-full h-96 rounded-sm" />
}
