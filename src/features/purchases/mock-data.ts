import { orderFields, type PurchaseOrder, type PurchaseOrderStatus, type PurchaseReferences } from './purchase.ts'

const fixtures = [
  { supplier: 'SUP-0001', storeId: 'ygn-01', lines: [['3', 36], ['4', 24]], history: ['draft'] },
  { supplier: 'SUP-0002', storeId: 'ygn-02', lines: [['1', 48], ['2', 24]], history: ['draft', 'pending'] },
  { supplier: 'SUP-0003', storeId: 'mdl-01', lines: [['5', 20]], history: ['draft', 'pending', 'approved'] },
  { supplier: 'SUP-0005', storeId: 'ygn-01', lines: [['7', 60], ['10', 30]],
    history: ['draft', 'pending', 'approved', 'partially_received'] },
  { supplier: 'SUP-0002', storeId: 'mdl-01', lines: [['12', 48]],
    history: ['draft', 'pending', 'approved', 'received'] },
  { supplier: 'SUP-0001', storeId: 'ygn-02', lines: [['6', 12]], history: ['draft', 'pending', 'cancelled'] },
] as const

export function seedOrders(refs: PurchaseReferences, nextNumber: () => string): PurchaseOrder[] {
  const now = Date.now()
  return fixtures.map(({ supplier, storeId, lines, history }, index) => {
    const vendor = refs.suppliers.find(row => row.supplierCode === supplier)
    if (!vendor) throw new Error('invalidSupplier')
    const items = lines.map(([productId, quantity]) => {
      const product = refs.products.find(row => row.id === productId)
      if (!product) throw new Error('invalidProduct')
      return { productId, quantity, unitCost: product.costPrice }
    })
    const fields = orderFields({ supplierId: vendor.id, storeId, items }, refs)
    const statusHistory = history.map((status: PurchaseOrderStatus, step) => ({
      id: crypto.randomUUID(), status, createdAt: new Date(now - (index + 1) * 86400000 + step * 3600000),
    }))
    const { status, createdAt: updatedAt } = statusHistory[statusHistory.length - 1]
    // Historical receipt examples are snapshots, not inventory operations.
    if (status === 'received') fields.items.forEach(item => { item.receivedQuantity = item.quantity })
    if (status === 'partially_received') fields.items[0].receivedQuantity = 30
    return {
      ...fields, id: crypto.randomUUID(), orderNumber: nextNumber(), status, statusHistory,
      createdAt: statusHistory[0].createdAt, updatedAt,
    }
  })
}
