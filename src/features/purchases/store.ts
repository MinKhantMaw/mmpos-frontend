import { create } from 'zustand'
import { seedOrders } from './mock-data.ts'
import {
  orderFields, transition, validateDraft, type PurchaseDraft, type PurchaseOrder, type PurchaseReferences,
} from './purchase.ts'

interface PurchaseState {
  orders: PurchaseOrder[]
  createDraft: (input: PurchaseDraft) => PurchaseOrder
  updateDraft: (id: string, input: PurchaseDraft) => PurchaseOrder
  submitOrder: (id: string) => PurchaseOrder
  approveOrder: (id: string) => PurchaseOrder
  cancelOrder: (id: string) => PurchaseOrder
  getOrderById: (id: string) => PurchaseOrder | undefined
  getOrdersByStore: (storeId: string) => PurchaseOrder[]
}

export function createPurchaseStore(references: () => PurchaseReferences) {
  let sequence = 0
  const nextNumber = () => `PO-${String(++sequence).padStart(6, '0')}`
  return create<PurchaseState>((set, get) => {
    function update(id: string, change: (order: PurchaseOrder) => PurchaseOrder) {
      const order = get().getOrderById(id)
      if (!order) throw new Error('orderNotFound')
      const updated = change(order)
      set(state => ({ orders: state.orders.map(row => row.id === id ? updated : row) }))
      return updated
    }

    return {
      orders: seedOrders(references(), nextNumber),
      createDraft(input) {
        const refs = references()
        const fields = orderFields(validateDraft(input, refs), refs)
        const now = new Date()
        const order: PurchaseOrder = {
          ...fields, id: crypto.randomUUID(), orderNumber: nextNumber(), status: 'draft',
          createdAt: now, updatedAt: now,
          statusHistory: [{ id: crypto.randomUUID(), status: 'draft', createdAt: now }],
        }
        set(state => ({ orders: [order, ...state.orders] }))
        return order
      },
      updateDraft: (id, input) => update(id, order => {
        if (order.status !== 'draft') throw new Error('notDraft')
        const refs = references()
        return { ...order, ...orderFields(validateDraft(input, refs), refs, order), updatedAt: new Date() }
      }),
      submitOrder: id => update(id, order => transition(order, 'pending', references())),
      approveOrder: id => update(id, order => transition(order, 'approved', references())),
      cancelOrder: id => update(id, order => transition(order, 'cancelled', references())),
      getOrderById: id => get().orders.find(order => order.id === id),
      getOrdersByStore: storeId => get().orders.filter(order => order.storeId === storeId),
    }
  })
}
