import type { SupabaseClient } from '@supabase/supabase-js'
import type { Locale } from '@/lib/i18n/dictionaries'
import type { ItemChange } from '@/lib/order-changes'

/**
 * An order's lines as an email in `locale` names them. Orders keep the
 * Portuguese name (it is what she reads in the backoffice), so an English
 * email looks up each piece's English name (products.name_en) and uses it
 * where there is one. Portuguese emails, a piece without an English name,
 * a deleted piece, or a database without the column: the lines as they are.
 */
export async function linesInLanguage<T extends { product_id?: string | null; product_name: string }>(
  db: SupabaseClient,
  lines: T[],
  locale: Locale
): Promise<T[]> {
  if (locale !== 'en' || lines.length === 0) return lines
  const ids = [...new Set(lines.map((l) => l.product_id).filter((id): id is string => !!id))]
  if (ids.length === 0) return lines
  const { data, error } = await db.from('products').select('id, name_en').in('id', ids)
  if (error || !data) return lines
  const english = new Map(
    (data as Array<{ id: string; name_en: string | null }>).map((p) => [p.id, p.name_en?.trim() || null])
  )
  return lines.map((line) => {
    const name = line.product_id ? english.get(line.product_id) : null
    return name ? { ...line, product_name: name } : line
  })
}

/** An order's changes (lib/order-changes.ts) with their pieces named as linesInLanguage names them. */
export async function changesInLanguage(db: SupabaseClient, changes: ItemChange[], locale: Locale): Promise<ItemChange[]> {
  if (locale !== 'en' || changes.length === 0) return changes
  const pieces = changes.flatMap((c) => (c.kind === 'replaced' ? [c.item, c.by] : [c.item]))
  const named = await linesInLanguage(db, pieces, locale)
  let i = 0
  return changes.map((c) => (c.kind === 'replaced' ? { ...c, item: named[i++], by: named[i++] } : { ...c, item: named[i++] }))
}
