import { createClient } from '@/lib/supabase/server'
import { ContentForm } from './ContentForm'
import { getDictionary } from '@/lib/i18n/dictionaries'
import {
  resolveHowItWorks,
  normaliseCopy,
  shareAboutPhotos,
  type LegacyHowItWorks,
} from '@/lib/copy'

export default async function AdminContentPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('site_settings')
    .select(
      'copy, hiw_intro, hiw_step1_title, hiw_step1_body, hiw_step2_title, hiw_step2_body, hiw_step3_title, hiw_step3_body, hiw_step4_title, hiw_step4_body, hiw_closing'
    )
    .eq('id', 1)
    .single()

  const copy = shareAboutPhotos(normaliseCopy(data?.copy))
  const legacy = (data as LegacyHowItWorks) ?? null

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-1">Textos do Site</h1>
      <p className="text-sm text-gray-600 mb-8">
        Aqui podes mudar os textos que aparecem no site. Cada secção corresponde a uma
        página.
      </p>
      <ContentForm
        initialCopy={copy}
        initialHowItWorks={{
          pt: resolveHowItWorks(copy, 'pt', legacy),
          en: resolveHowItWorks(copy, 'en', null),
        }}
        defaults={{ pt: getDictionary('pt'), en: getDictionary('en') }}
      />
    </div>
  )
}
