'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { previewMarked } from '@/lib/preview'

export function PauseWatcher() {
  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      .channel('pause-watcher')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'site_settings', filter: 'id=eq.1' },
        (payload) => {
          const { is_paused } = payload.new as { is_paused: boolean }
          const path = window.location.pathname

          // Never redirect admins, nor anyone in test mode (lib/preview.ts)
          if (path.startsWith('/admin') || previewMarked()) return

          if (is_paused) {
            window.location.href = '/paused'
          } else if (path === '/paused') {
            window.location.href = '/'
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return null
}
