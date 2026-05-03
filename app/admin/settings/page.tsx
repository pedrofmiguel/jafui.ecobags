import { createClient } from '@/lib/supabase/server'
import { SiteSettingsForm } from './SiteSettingsForm'

export default async function AdminSettingsPage() {
  const supabase = await createClient()
  const { data: settings } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .single()

  return (
    <div>
      <h1 className="text-2xl font-light tracking-[0.1em] uppercase text-ink mb-2">
        Site Settings
      </h1>
      <p className="text-xs text-[#8C7D67] mb-8">
        Pause the public store while you&apos;re away or doing maintenance.
      </p>
      <SiteSettingsForm settings={settings} />
    </div>
  )
}
