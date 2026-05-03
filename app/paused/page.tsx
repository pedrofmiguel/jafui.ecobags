import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export const revalidate = 0

export default async function PausedPage() {
  const supabase = await createClient()
  const { data: settings } = await supabase
    .from('site_settings')
    .select('is_paused, pause_title, pause_message')
    .eq('id', 1)
    .single()

  // Site is live again — send visitors home
  if (!settings?.is_paused) redirect('/')

  const title = settings.pause_title ?? "We'll be back soon"
  const message = settings.pause_message ?? ''

  return (
    <div className="min-h-screen bg-[#C4B49C] flex flex-col items-center justify-center px-4 text-center">
      <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-4">Jafui Ecobags</p>
      <h1 className="text-3xl md:text-5xl font-light tracking-[0.15em] uppercase text-ink mb-6 max-w-lg">
        {title}
      </h1>
      {message && (
        <p className="text-sm text-[#8C7D67] max-w-sm leading-relaxed">{message}</p>
      )}
      <div className="mt-12 w-8 h-px bg-[#A89880]" />
    </div>
  )
}
