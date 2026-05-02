import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem } from '@/types'

interface CartStore {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (product_id: string, variantId?: string) => void
  updateQuantity: (product_id: string, quantity: number, variantId?: string) => void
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
        const key = newItem.variant?.id ?? newItem.product_id
        const existing = items.find(
          (i) => (i.variant?.id ?? i.product_id) === key
        )
        if (existing) {
          set({
            items: items.map((i) =>
              (i.variant?.id ?? i.product_id) === key
                ? { ...i, quantity: i.quantity + newItem.quantity }
                : i
            ),
          })
        } else {
          set({ items: [...items, newItem] })
        }
      },

      removeItem: (product_id, variantId) => {
        set({
          items: get().items.filter((i) =>
            variantId ? i.variant?.id !== variantId : i.product_id !== product_id
          ),
        })
      },

      updateQuantity: (product_id, quantity, variantId) => {
        const key = variantId ?? product_id
        if (quantity <= 0) {
          get().removeItem(product_id, variantId)
          return
        }
        set({
          items: get().items.map((i) =>
            (variantId ? i.variant?.id : i.product_id) === key
              ? { ...i, quantity }
              : i
          ),
        })
      },

      clearCart: () => set({ items: [] }),

      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      totalPrice: () =>
        get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    }),
    { name: 'jafui-cart' }
  )
)
