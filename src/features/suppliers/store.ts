import { create } from 'zustand'
import { useInventory } from '../inventory/store.ts'
import { createPurchaseStore } from '../purchases/store.ts'
import { supplierSeeds } from './mock-data.ts'
import { supplierSchema, type Supplier, type SupplierInput } from './supplier.ts'

interface SupplierState {
  suppliers: Supplier[]
  saveSupplier: (input: SupplierInput, id?: string) => void
  deleteSupplier: (id: string) => 'supplierInUse' | undefined
}

export function createSupplierStore(isReferenced: (id: string) => boolean = () => false) {
  let sequence = 0
  function createRecord(input: SupplierInput): Supplier {
    const now = new Date()
    return {
      ...input, id: crypto.randomUUID(), supplierCode: `SUP-${String(++sequence).padStart(4, '0')}`,
      createdAt: now, updatedAt: now,
    }
  }

  return create<SupplierState>(set => ({
    suppliers: supplierSeeds.map(createRecord),
    saveSupplier(input, id) {
      const values = supplierSchema.parse(input)
      set(({ suppliers }) => ({
        suppliers: id === undefined ? [createRecord(values), ...suppliers] :
          suppliers.map(row => row.id === id ? { ...row, ...values, updatedAt: new Date() } : row),
      }))
    },
    deleteSupplier(id) {
      if (isReferenced(id)) return 'supplierInUse'
      set(({ suppliers }) => ({ suppliers: suppliers.filter(row => row.id !== id) }))
    },
  }))
}

export const useSuppliers = createSupplierStore((id): boolean =>
  usePurchases.getState().orders.some(order => order.supplierId === id))

export const usePurchases = createPurchaseStore(() => ({
  suppliers: useSuppliers.getState().suppliers,
  products: useInventory.getState().products,
}))
