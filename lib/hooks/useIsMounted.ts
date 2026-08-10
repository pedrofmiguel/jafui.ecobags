'use client'

import { useSyncExternalStore } from 'react'

/** Nothing to subscribe to — mounted state never changes after hydration. */
const noopSubscribe = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

/**
 * True once hydrated, false during SSR and the first client render.
 *
 * Needed wherever we read persisted browser state (zustand's localStorage
 * stores) that the server can't know about — rendering it directly would
 * cause a hydration mismatch.
 *
 * Uses useSyncExternalStore rather than the older
 * `useState(false)` + `useEffect(() => setMounted(true))` pattern, which
 * triggers an extra render pass and violates react-hooks/set-state-in-effect.
 */
export function useIsMounted(): boolean {
  return useSyncExternalStore(noopSubscribe, getClientSnapshot, getServerSnapshot)
}
