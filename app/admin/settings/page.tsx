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
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-2">Definições</h1>
      <p className="text-sm text-gray-600 mb-8">
        Estado do site e os textos dos ecrãs de pausa e «Em breve».
      </p>
      <SiteSettingsForm settings={settings} />
    </div>
  )
}
