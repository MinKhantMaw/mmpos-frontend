import { createStore } from 'zustand/vanilla'
import { discountAmount, preparePayment, totals, validQuantity } from '../cart.ts'
import type { Cart, Customer, DiscountRequest, Method, PosServices, Product, Transaction } from '../types.ts'

interface PosState {
  cart: Cart
  pending: boolean
  receipt: Transaction | null
  setQuantity: (product: Product, quantity: number) => boolean
  remove: (id: string) => void
  clear: () => void
  selectCustomer: (customer: Customer | null) => void
  removeDiscount: () => void
  review: (request: DiscountRequest, approve: boolean) => Promise<boolean>
  checkout: (method: Method, received: string) => Promise<boolean>
  dismissReceipt: () => void
}

function emptyCart(): Cart {
  return { id: crypto.randomUUID(), lines: [], customer: null, discount: null }
}

export function createPosStore(storeId: string, services: PosServices) {
  return createStore<PosState>((set, get) => {
    function edit(changes: Partial<Pick<Cart, 'lines' | 'customer'>>) {
      if (!get().pending) {
        set({ cart: { ...get().cart, ...changes, id: crypto.randomUUID(), discount: null } })
      }
    }
    return {
      cart: emptyCart(),
      pending: false,
      receipt: null,
      setQuantity(product, quantity) {
        if (get().pending || !validQuantity(product, quantity)) return false
        const { lines } = get().cart
        const existing = lines.find(line => line.product.id === product.id)
        if (existing?.quantity === quantity) return true
        edit({ lines: existing
          ? lines.map(line => line === existing ? { product, quantity } : line)
          : [...lines, { product, quantity }] })
        return true
      },
      remove(id) {
        edit({ lines: get().cart.lines.filter(line => line.product.id !== id) })
      },
      clear() {
        if (!get().pending) set({ cart: emptyCart() })
      },
      selectCustomer(customer) {
        if (get().cart.customer?.id !== customer?.id) edit({ customer })
      },
      removeDiscount() {
        edit({})
      },
      async review(request, approve) {
        const { pending, cart } = get()
        const amount = discountAmount(request, totals(cart).subtotal)
        if (pending || amount === null) return false
        set({ pending: true })
        try {
          const discount = await services.approval.review(cart, request, approve)
          if (!approve || !discount || discount.cartId !== cart.id || discount.amount !== amount) return false
          set({ cart: { ...cart, discount } })
          return true
        } finally {
          set({ pending: false })
        }
      },
      async checkout(method, received) {
        const { cart, pending } = get()
        if (pending || !cart.lines.length || cart.lines.some(line => !validQuantity(line.product, line.quantity))) return false
        const { subtotal, total } = totals(cart)
        if (cart.discount && (cart.discount.cartId !== cart.id || !cart.discount.approvalId ||
          discountAmount(cart.discount, subtotal) !== cart.discount.amount)) return false
        const payment = preparePayment(method, received, total)
        if (!payment) return false
        set({ pending: true })
        try {
          await services.payment.confirm(payment, total)
          const receipt = await services.transactions.save({
            order: `DEMO-${cart.id}`, createdAt: new Date(), storeId, cart, payment, subtotal, total,
          })
          set({ receipt, cart: emptyCart() })
          return true
        } finally {
          set({ pending: false })
        }
      },
      dismissReceipt() {
        set({ receipt: null })
      },
    }
  })
}

export type PosStore = ReturnType<typeof createPosStore>
