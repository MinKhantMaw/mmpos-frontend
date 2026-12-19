import { z } from 'zod'
import { stores } from '../../services/mock/stores.ts'
import type { CatalogProduct } from '../products/catalog.ts'
import type { Supplier } from '../suppliers/supplier.ts'

export type PurchaseOrderStatus =
  | 'draft' | 'pending' | 'approved' | 'partially_received' | 'received' | 'cancelled'

export interface PurchaseStatusHistory {
  id: string
  status: PurchaseOrderStatus
  createdAt: Date
}

export interface PurchaseOrderItem {
  id: string
  productId: string
  productSnapshot: Pick<CatalogProduct, 'name' | 'translatedName' | 'sku' | 'unit'>
  quantity: number
  receivedQuantity: number
  unitCost: bigint
  lineSubtotal: bigint
}

export interface PurchaseOrder {
  id: string
  orderNumber: string
  supplierId: string
  supplierSnapshot: Pick<Supplier, 'supplierCode' | 'supplierName'>
  storeId: string
  items: PurchaseOrderItem[]
  grandTotal: bigint
  notes: string
  status: PurchaseOrderStatus
  statusHistory: PurchaseStatusHistory[]
  createdAt: Date
  updatedAt: Date
}

export interface PurchaseReferences {
  suppliers: readonly Supplier[]
  products: readonly CatalogProduct[]
}

const draftSchema = z.object({
  supplierId: z.string(),
  storeId: z.string().refine(id => stores.some(store => store.id === id), 'invalidStore'),
  notes: z.string().trim().default(''),
  items: z.array(z.object({
    productId: z.string(),
    quantity: z.int().positive(),
    unitCost: z.bigint().nonnegative(),
  })).refine(items => new Set(items.map(item => item.productId)).size === items.length, 'duplicateProduct'),
})

export type PurchaseDraft = z.input<typeof draftSchema>

export function validateDraft(input: PurchaseDraft, refs: PurchaseReferences, submitting = false) {
  return draftSchema
    .refine(data => refs.suppliers.some(row => row.id === data.supplierId && row.status === 'active'),
      { path: ['supplierId'], message: 'invalidSupplier' })
    .refine(data => data.items.every(item => refs.products.some(row => row.id === item.productId && row.isActive)),
      { path: ['items'], message: 'invalidProduct' })
    .refine(data => !submitting || data.items.length > 0, { path: ['items'], message: 'itemsRequired' })
    .parse(input)
}

export function orderFields(input: PurchaseDraft, refs: PurchaseReferences, previous?: PurchaseOrder) {
  const supplier = refs.suppliers.find(row => row.id === input.supplierId)
  if (!supplier) throw new Error('invalidSupplier')
  const items = input.items.map(({ productId, quantity, unitCost }) => {
    const product = refs.products.find(row => row.id === productId)
    if (!product) throw new Error('invalidProduct')
    const { name, translatedName, sku, unit } = product
    const existing = previous?.items.find(item => item.productId === productId)
    return {
      id: existing?.id ?? crypto.randomUUID(),
      productId, productSnapshot: existing?.productSnapshot ?? { name, translatedName, sku, unit },
      quantity, unitCost, receivedQuantity: 0, lineSubtotal: BigInt(quantity) * unitCost,
    }
  })
  return {
    supplierId: supplier.id,
    supplierSnapshot: previous?.supplierId === supplier.id ? previous.supplierSnapshot :
      { supplierCode: supplier.supplierCode, supplierName: supplier.supplierName },
    storeId: input.storeId, notes: input.notes ?? '', items,
    grandTotal: items.reduce((sum, item) => sum + item.lineSubtotal, 0n),
  }
}

const transitions: Record<PurchaseOrderStatus, readonly PurchaseOrderStatus[]> = {
  draft: ['pending', 'cancelled'],
  pending: ['approved', 'cancelled'],
  approved: ['cancelled'],
  partially_received: [],
  received: [],
  cancelled: [],
}

export type WorkflowTarget = 'pending' | 'approved' | 'cancelled'

export function canTransition(order: PurchaseOrder, status: WorkflowTarget) {
  return transitions[order.status].includes(status) && !order.items.some(item => item.receivedQuantity > 0)
}

export function transition(order: PurchaseOrder, status: WorkflowTarget, refs: PurchaseReferences) {
  if (!canTransition(order, status)) throw new Error('invalidTransition')
  if (status !== 'cancelled') validateDraft(order, refs, true)
  const updatedAt = new Date()
  return {
    ...order, status, updatedAt,
    statusHistory: [...order.statusHistory, { id: crypto.randomUUID(), status, createdAt: updatedAt }],
  }
}
