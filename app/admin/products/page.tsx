import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { DeleteProductButton } from './DeleteProductButton'

export default async function AdminProductsPage() {
  const supabase = await createClient()
  const { data: products } = await supabase
    .from('products')
    .select('id, name, slug, price, is_active, is_surprise, created_at')
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-light tracking-[0.1em] uppercase text-ink">Products</h1>
        <Link
          href="/admin/products/new"
          className="bg-ink text-[#F7F3EE] text-xs tracking-widest uppercase px-5 py-3 hover:bg-[#8C7D67] transition-colors"
        >
          + New Product
        </Link>
      </div>

      {!products || products.length === 0 ? (
        <p className="text-sm text-[#8C7D67]">No products yet.</p>
      ) : (
        <div className="bg-[#D5C5B0] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#A89880]/40">
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Name</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Price</th>
                <th className="text-left px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Status</th>
                <th className="text-right px-4 py-3 text-[10px] tracking-widest uppercase text-[#8C7D67] font-normal">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p, i) => (
                <tr
                  key={p.id}
                  className={`border-b border-[#A89880]/20 ${i % 2 === 0 ? '' : 'bg-[#C4B49C]/30'}`}
                >
                  <td className="px-4 py-3 text-ink font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-[#8C7D67]">€{Number(p.price).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[9px] tracking-widest uppercase px-2 py-0.5 ${p.is_active ? 'bg-ink text-[#F7F3EE]' : 'bg-[#A89880]/40 text-[#8C7D67]'}`}>
                      {p.is_active ? 'Active' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="text-[10px] tracking-widest uppercase text-ink hover:text-[#8C7D67] transition-colors"
                      >
                        Edit
                      </Link>
                      <DeleteProductButton id={p.id} name={p.name} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
