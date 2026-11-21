import { create } from 'zustand'

/**
 * Whether the cart drawer is open. Shared rather than kept in the header,
 * so the product page can open the drawer straight after a piece is added
 * instead of showing a notice that disappears. Not persisted: a reload
 * starts with it closed.
 */
interface CartDrawerStore {
  open: boolean
  setOpen: (open: boolean) => void
}

export const useCartDrawer = create<CartDrawerStore>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
