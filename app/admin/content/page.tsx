import { createClient } from '@/lib/supabase/server'
import { ContentForm } from './ContentForm'
import { getDictionary } from '@/lib/i18n/dictionaries'
import type { SiteCopy } from '@/lib/copy'

export default async function AdminContentPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('site_settings')
    .select('copy')
    .eq('id', 1)
    .single()

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-1">Textos do Site</h1>
      <p className="text-sm text-gray-400 mb-8">
        Altera os textos das páginas públicas. Deixa um campo vazio para voltar ao texto
        original.
      </p>
      <ContentForm
        initialCopy={(data?.copy as SiteCopy) ?? {}}
        defaults={getDictionary('pt')}
      />
    </div>
  )
}
