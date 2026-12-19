import { z } from 'zod'
import { stores } from '../../services/mock/stores.ts'
import { normalizeDigits } from '../pos/cart.ts'
import { quantity, type CatalogProduct } from '../products/catalog.ts'

export interface InventoryRecord {
  id: string
  productId: string
  storeId: string
  quantity: number
  updatedAt: Date
}

export function inventoryRow(productId: string, storeId: string, quantity: number, updatedAt: Date): InventoryRecord {
  return { id: `${storeId}:${productId}`, productId, storeId, quantity, updatedAt }
}

export function stockStatus(available: number, minimum: number): 'out' | 'low' | 'inStock' {
  if (available === 0) return 'out'
  return available <= minimum ? 'low' : 'inStock'
}

export function stockRows(products: CatalogProduct[], inventory: InventoryRecord[], storeId: string) {
  const byId = new Map(products.map(product => [product.id, product]))
  return inventory.filter(row => row.storeId === storeId).map(row => {
    const product = byId.get(row.productId)
    if (!product) throw new Error(`Missing product ${row.productId}`)
    return { ...row, product, status: stockStatus(row.quantity, product.minimumStockLevel) }
  })
}

export type StockRow = ReturnType<typeof stockRows>[number]

export function stockSummary(rows: StockRow[]) {
  return {
    products: rows.length,
    quantity: rows.reduce((sum, row) => sum + BigInt(row.quantity), 0n),
    low: rows.filter(row => row.status === 'low').length,
    out: rows.filter(row => row.status === 'out').length,
    valuation: rows.reduce((sum, row) => sum + row.product.costPrice * BigInt(row.quantity), 0n),
  }
}

export const initialFilters = { search: '', category: '', status: '', activity: '' }
export function filterStock(rows: StockRow[], filters: typeof initialFilters) {
  const search = normalizeDigits(filters.search.trim()).toLowerCase()
  return rows.filter(({ product, status }) =>
    (!filters.category || filters.category === product.categoryId) &&
    (!filters.status || filters.status === status) &&
    (!filters.activity || product.isActive === (filters.activity === 'active')) &&
    [product.name, product.translatedName, product.sku, product.barcode].some(value =>
      value && normalizeDigits(value).toLowerCase().includes(search)))
}

export const adjustmentTypes = ['increase', 'decrease', 'exact'] as const
const storeId = z.string().refine(value => stores.some(store => store.id === value), 'required')
const movement = z.object({
  productId: z.string().min(1, 'required'),
  storeId,
  quantity,
  notes: z.string().trim(),
})
export const adjustmentSchema = movement.extend({
  type: z.enum(adjustmentTypes, { error: 'required' }),
  reason: z.string().trim().min(1, 'required'),
}).refine(data => data.type === 'exact' || data.quantity > 0, { path: ['quantity'], error: 'positive' })
export const transferSchema = movement.extend({
  destinationId: storeId,
  quantity: quantity.refine(value => value > 0, 'positive'),
}).refine(data => data.storeId !== data.destinationId, { path: ['destinationId'], error: 'different' })

export type AdjustmentInput = z.input<typeof adjustmentSchema>
export type TransferInput = z.input<typeof transferSchema>
export type Adjustment = z.output<typeof adjustmentSchema> & {
  id: string; createdAt: Date; before: number; after: number
}
export type Transfer = z.output<typeof transferSchema> & {
  id: string; createdAt: Date; status: 'draft' | 'completed' | 'cancelled'
}

export function available(inventory: InventoryRecord[], productId: string, storeId: string) {
  return inventory.find(row => row.storeId === storeId && row.productId === productId)?.quantity
}

export function checkTransfer(inventory: InventoryRecord[], input: z.output<typeof transferSchema>) {
  const source = available(inventory, input.productId, input.storeId)
  const destination = available(inventory, input.productId, input.destinationId)
  if (source === undefined || destination === undefined) return 'required'
  if (source < input.quantity) return 'insufficient'
  if (!Number.isSafeInteger(destination + input.quantity)) return 'integer'
}
