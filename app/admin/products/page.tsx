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
        <h1 className="text-2xl font-light tracking-[0.1em] uppercase text-ink">Produtos</h1>
        <Link
          href="/admin/products/new"
          className="bg-ink text-[#F7F3EE] text-xs tracking-widest uppercase px-5 py-3 hover:bg-[#8C7D67] transition-colors"
        >
          + Novo Produto
        </Link>
      </div>

      {!products || products.length === 0 ? (
        <p className="text-sm text-[#8C7D67]">Ainda sem produtos.</p>
      ) : (
        <div className="bg-[#D5C5B0] overflow-hidden overflow-x-auto">
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr className="border-b border-[#A89880]/40">
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Nome</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Preço</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Estado</th>
                <th className="text-right px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Ações</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p, i) => (
                <ProductRow key={p.id} product={p} striped={i % 2 !== 0} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
