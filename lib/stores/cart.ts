import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem } from '@/types'

/**
 * Every bag is one of a kind, so the cart holds each piece once, at
 * quantity 1. There is no quantity to change: adding a piece that is
 * already in the cart does nothing, and the only way out is to remove it.
 * The order API enforces the same rule, so a hand-made request cannot
 * order a piece twice either.
 */

/** A piece is its variant when it has one, the product otherwise. */
export function pieceKey(item: { product_id: string; variant?: { id: string } }): string {
  return item.variant?.id ?? item.product_id
}

/** One line per piece, each at quantity 1. */
function onePerPiece(items: CartItem[]): CartItem[] {
  const seen = new Set<string>()
  const out: CartItem[] = []
  for (const item of items) {
    const key = pieceKey(item)
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ ...item, quantity: 1 })
  }
  return out
}

interface CartStore {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (product_id: string, variantId?: string) => void
  clearCart: () => void
  totalItems: () => number
  totalPrice: () => number
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (newItem) => {
        const { items } = get()
        const key = pieceKey(newItem)
        if (items.some((i) => pieceKey(i) === key)) return
        set({ items: [...items, { ...newItem, quantity: 1 }] })
      },

      removeItem: (product_id, variantId) => {
        set({
          items: get().items.filter((i) =>
            variantId ? i.variant?.id !== variantId : i.product_id !== product_id
          ),
        })
      },

      clearCart: () => set({ items: [] }),

      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      totalPrice: () =>
        get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    }),
    {
      name: 'jafui-cart',
      // Version 1 caps each piece at one. A cart saved before that could
      // hold the same piece twice, so it is folded down on load.
      version: 1,
      migrate: (persisted) => {
        const state = (persisted ?? {}) as Partial<CartStore>
        return { ...state, items: onePerPiece(state.items ?? []) } as CartStore
      },
    }
  )
)
