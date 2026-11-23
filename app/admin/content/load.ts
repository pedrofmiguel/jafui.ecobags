import { createClient } from '@/lib/supabase/server'
import { getDictionary } from '@/lib/i18n/dictionaries'
import {
  resolveHowItWorks,
  normaliseCopy,
  shareAboutPhotos,
  foldLegacyText,
  type LegacyHowItWorks,
} from '@/lib/copy'
import { foldEmailColumns, heldEmailColumns } from '@/lib/email-templates'

/** Everything Textos edits, as its list and each of its subpages open with it. */
export async function loadTextos() {
  const supabase = await createClient()
  const [{ data }, { data: types }] = await Promise.all([
    // `*`: the old Como Funciona fields and the old email subject and
    // message columns, whichever of them this database has.
    supabase.from('site_settings').select('*').eq('id', 1).single(),
    // For Sobre's O Que Criamos: which Tipos de Produto each piece opens the Loja on.
    supabase.from('product_categories').select('id, name').order('sort_order').order('name'),
  ])

  // Texts saved under the old named fields and columns move into `text`, so
  // each text has one field and is saved in one place.
  const copy = foldEmailColumns(foldLegacyText(shareAboutPhotos(normaliseCopy(data?.copy))), data)
  const legacy = (data as LegacyHowItWorks) ?? null

  return {
    copy,
    howItWorks: { pt: resolveHowItWorks(copy, 'pt', legacy), en: resolveHowItWorks(copy, 'en', null) },
    defaults: { pt: getDictionary('pt'), en: getDictionary('en') },
    productTypes: (types ?? []) as { id: string; name: string }[],
    oldEmailColumns: heldEmailColumns(data),
  }
}
