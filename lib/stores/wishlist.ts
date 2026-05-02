import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { WishlistItem } from '@/types'

interface WishlistStore {
  items: WishlistItem[]
  addItem: (item: WishlistItem) => void
  removeItem: (product_id: string) => void
  hasItem: (product_id: string) => boolean
  totalItems: () => number
}

export const useWishlistStore = create<WishlistStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) => {
        if (!get().hasItem(item.product_id)) {
          set({ items: [...get().items, item] })
        }
      },

      removeItem: (product_id) => {
        set({ items: get().items.filter((i) => i.product_id !== product_id) })
      },

      hasItem: (product_id) =>
        get().items.some((i) => i.product_id === product_id),

      totalItems: () => get().items.length,
    }),
    { name: 'jafui-wishlist' }
  )
)
