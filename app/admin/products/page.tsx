import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ProductRow } from './ProductRow'

export default async function AdminProductsPage() {
  const supabase = await createClient()
  const { data: products } = await supabase
    .from('products')
    .select('id, name, slug, price, is_active, is_surprise, created_at')
    .order('created_at', { ascending: false })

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

      {!products || products.length === 0 ? (
        <p className="text-sm text-gray-600 py-8">Ainda sem produtos.</p>
      ) : (
        <div className="bg-white border border-gray-200 rounded-sm overflow-hidden overflow-x-auto">
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-gray-600 font-medium">Nome</th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-gray-600 font-medium">Preço</th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-gray-600 font-medium">Estado</th>
                <th className="text-right px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-gray-600 font-medium">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map((p) => (
                <ProductRow key={p.id} product={p} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
