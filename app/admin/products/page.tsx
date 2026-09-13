import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ProductRow } from './ProductRow'

interface Row {
  id: string
  name: string
  slug: string
  price: number
  is_active: boolean
  is_surprise: boolean
  is_featured: boolean
  is_category: boolean
  parent_id: string | null
  created_at: string
}

export default async function AdminProductsPage() {
  const supabase = await createClient()
  const { data: products } = await supabase
    .from('products')
    .select('id, name, slug, price, is_active, is_surprise, is_featured, is_category, parent_id, created_at')
    .order('created_at', { ascending: false })

  const all = (products ?? []) as Row[]

  // Flatten into display order: each categoria followed by its own products.
  // Nesting is capped at one level in the database, so a single pass is enough.
  const childrenOf = new Map<string, Row[]>()
  for (const p of all) {
    if (!p.parent_id) continue
    const list = childrenOf.get(p.parent_id) ?? []
    list.push(p)
    childrenOf.set(p.parent_id, list)
  }

  const ordered: Array<{ row: Row; depth: number; childCount: number }> = []
  for (const p of all) {
    if (p.parent_id) continue
    const kids = childrenOf.get(p.id) ?? []
    ordered.push({ row: p, depth: 0, childCount: kids.length })
    for (const kid of kids) ordered.push({ row: kid, depth: 1, childCount: 0 })
  }

  // A child whose parent is missing would otherwise vanish from this list
  // entirely, leaving no way to reach or fix it.
  const shown = new Set(ordered.map((o) => o.row.id))
  for (const p of all) {
    if (!shown.has(p.id)) ordered.push({ row: p, depth: 0, childCount: 0 })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-xl font-semibold text-[#0D0D0D]">Produtos</h1>
        <Link
          href="/admin/products/new"
          className="bg-[#0D0D0D] text-white text-xs tracking-widest uppercase px-5 py-3 hover:bg-gray-800 transition-colors"
        >
          + Novo Produto
        </Link>
      </div>

      {ordered.length === 0 ? (
        <p className="text-sm text-gray-600 py-8">Ainda sem produtos.</p>
      ) : (
        <div className="bg-white border border-gray-200 rounded-sm overflow-hidden overflow-x-auto">
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-gray-600">Nome</th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-gray-600">Preço</th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-gray-600">Estado</th>
                <th className="text-right px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-gray-600">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {ordered.map(({ row, depth, childCount }) => (
                <ProductRow key={row.id} product={row} depth={depth} childCount={childCount} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
