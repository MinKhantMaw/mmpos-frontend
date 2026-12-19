import { discountAmount, totals } from '../cart.ts'
import { customers, products } from '../data/catalog.ts'
import type { PosServices, Transaction } from '../types.ts'

const records = new Map<string, Transaction>()

export const mockServices: PosServices = {
  products: {
    async list() {
      return { products, customers }
    },
  },
  approval: {
    async review(cart, request, approve) {
      const amount = discountAmount(request, totals(cart).subtotal)
      if (!approve || amount === null) return null
      return { ...request, amount, approvalId: crypto.randomUUID(), cartId: cart.id }
    },
  },
  payment: {
    async confirm(payment, total) {
      if (payment.method === 'cash' && (payment.received < total || payment.change !== payment.received - total)) {
        throw new Error('Invalid mock cash payment')
      }
    },
  },
  transactions: {
    async save(record) {
      const existing = records.get(record.cart.id)
      if (existing) return existing
      records.set(record.cart.id, record)
      return record
    },
  },
}
