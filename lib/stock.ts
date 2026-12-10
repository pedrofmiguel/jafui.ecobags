import type { createServiceClient } from '@/lib/supabase/service'

/**
 * Setting a piece aside for an order and giving it back: at the checkout
 * (app/api/orders) and when she swaps a piece in a pending order
 * (app/api/orders/[id]/items). Moved here from the checkout's route as it was.
 */

export type Db = ReturnType<typeof createServiceClient>

/** A product as the stock check reads it. `stock` is absent before the 2026-11-19 migration. */
export interface StockProduct {
  id: string
  price: number
  is_active: boolean
  stock?: number
  variants: Array<{ id: string; price_modifier: number; stock: number; is_active: boolean }>
}

/** A piece this order took, and the stock it had, so it can be put back. */
export interface Taken {
  table: 'products' | 'product_variants'
  id: string
  stock: number
}

/**
 * Takes one piece: the variant's, or the product's own when it has no
 * variants. Only succeeds if the stock is still what was read, so of two
 * customers ordering the last piece at once, one gets it and the other is
 * told it is gone. A variant left with none is switched off.
 *
 * Returns null when the piece is gone, and 'untracked' for a product
 * without variants on a database that has no products.stock yet.
 */
export async function takePiece(
  db: Db,
  product: StockProduct,
  variantId: string | null
): Promise<Taken | 'untracked' | null> {
  if (variantId) {
    const v = product.variants.find((x) => x.id === variantId)
    if (!v) return null
    const left = v.stock - 1
    const { data, error } = await db
      .from('product_variants')
      .update({ stock: left, is_active: left > 0 })
      .eq('id', v.id)
      .eq('stock', v.stock)
      .eq('is_active', true)
      .select('id')
    if (error) console.error('Taking variant stock failed:', error)
    return data?.length ? { table: 'product_variants', id: v.id, stock: v.stock } : null
  }

  if (typeof product.stock !== 'number') return 'untracked'
  const { data, error } = await db
    .from('products')
    .update({ stock: product.stock - 1 })
    .eq('id', product.id)
    .eq('stock', product.stock)
    .select('id')
  if (error) console.error('Taking product stock failed:', error)
  return data?.length ? { table: 'products', id: product.id, stock: product.stock } : null
}

/** Returns pieces taken for an order that did not go through. */
export async function putBack(db: Db, taken: Taken[]) {
  for (const t of taken) {
    const back = t.table === 'product_variants' ? { stock: t.stock, is_active: true } : { stock: t.stock }
    // Only if nothing has changed it since; otherwise the backoffice's
    // newer number stands.
    const { error } = await db.from(t.table).update(back).eq('id', t.id).eq('stock', t.stock - 1)
    if (error) console.error(`Putting stock back failed (${t.table} ${t.id}):`, error)
  }
}
