import { create } from 'zustand'
import { stores } from '../../services/mock/stores.ts'
import { products as seeds } from '../pos/data/catalog.ts'
import {
  categorySchema, productSchema, seedName,
  type CatalogProduct, type Category, type CategoryInput, type ProductInput,
} from '../products/catalog.ts'
import {
  adjustmentSchema, available, checkTransfer, inventoryRow, transferSchema,
  type Adjustment, type AdjustmentInput, type InventoryRecord, type Transfer, type TransferInput,
} from './inventory.ts'

// Extra mock fields keyed by the stable Phase 6 IDs: cost, minimum, Hledan and Mandalay quantities.
const details: Record<string, [bigint, number, number, number]> = {
  '1': [550n, 10, 20, 14], '2': [1800n, 6, 18, 0], '3': [850n, 10, 7, 36],
  '4': [1500n, 8, 15, 22], '5': [15000n, 10, 21, 7], '6': [7600n, 15, 12, 18],
  '7': [1250n, 20, 32, 40], '8': [3400n, 12, 6, 15], '9': [1750n, 5, 0, 9],
  '10': [1100n, 5, 20, 15], '11': [1700n, 4, 9, 2], '12': [950n, 6, 28, 11],
}

function seedCatalog() {
  const now = new Date()
  const defaults = { description: '', isActive: true, createdAt: now, updatedAt: now }
  const categories = [...new Set(seeds.map(seed => seed.category))].map(id => ({
    id, ...seedName(id), ...defaults,
  }))
  const inventory: InventoryRecord[] = []
  const products = seeds.map(({ id, sku, barcode, unit, name, category, price, stock }) => {
    const [costPrice, minimumStockLevel, hledan, mandalay] = details[id]
    const quantities: Record<string, number> = { 'ygn-01': stock, 'ygn-02': hledan, 'mdl-01': mandalay }
    for (const store of stores) inventory.push(inventoryRow(id, store.id, quantities[store.id] ?? 0, now))
    return {
      id, sku, barcode, unit, ...seedName(name), ...defaults,
      categoryId: category, sellingPrice: price, costPrice, minimumStockLevel,
    }
  })
  return { categories, products, inventory }
}

interface InventoryState {
  products: CatalogProduct[]
  categories: Category[]
  inventory: InventoryRecord[]
  adjustments: Adjustment[]
  transfers: Transfer[]
  saveProduct: (input: ProductInput, id?: string, image?: string) => void
  saveCategory: (input: CategoryInput, id?: string) => void
  toggleProduct: (id: string) => void
  deleteCategory: (id: string) => 'assigned' | undefined
  adjust: (input: AdjustmentInput) => string | undefined
  draft: (input: TransferInput) => string | undefined
  resolveTransfer: (id: string, status: 'completed' | 'cancelled') => string | undefined
}

function identity(previous: Category | CatalogProduct | undefined, name: string, now: Date) {
  return {
    id: previous?.id ?? crypto.randomUUID(),
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
    translatedName: previous?.name === name ? previous.translatedName : undefined,
  }
}

export const createInventoryStore = () => create<InventoryState>((set, get) => ({
  ...seedCatalog(),
  adjustments: [],
  transfers: [],
  saveProduct(input, id, image) {
    const { products, categories, inventory } = get()
    const fields = productSchema(products, categories, id).parse(input)
    const previous = products.find(product => product.id === id)
    const now = new Date()
    const product = { ...fields, ...identity(previous, fields.name, now), image }
    set({
      products: previous ? products.map(row => row.id === id ? product : row) : [product, ...products],
      inventory: previous ? inventory : [
        ...inventory, ...stores.map(store => inventoryRow(product.id, store.id, 0, now)),
      ],
    })
  },
  saveCategory(input, id) {
    const { categories } = get()
    const fields = categorySchema(categories, id).parse(input)
    const previous = categories.find(row => row.id === id)
    const category = { ...fields, ...identity(previous, fields.name, new Date()) }
    set({ categories: previous ? categories.map(row => row.id === id ? category : row) : [category, ...categories] })
  },
  toggleProduct(id) {
    set(state => ({ products: state.products.map(row => row.id === id
      ? { ...row, isActive: !row.isActive, updatedAt: new Date() } : row) }))
  },
  deleteCategory(id) {
    if (get().products.some(product => product.categoryId === id)) return 'assigned'
    set(state => ({ categories: state.categories.filter(row => row.id !== id) }))
  },
  adjust(input) {
    const parsed = adjustmentSchema.safeParse(input)
    if (!parsed.success) return parsed.error.issues[0].message
    const data = parsed.data
    const { inventory, adjustments } = get()
    const before = available(inventory, data.productId, data.storeId)
    if (before === undefined) return 'required'
    const after = data.type === 'exact' ? data.quantity
      : before + (data.type === 'increase' ? data.quantity : -data.quantity)
    if (after < 0) return 'insufficient'
    if (!Number.isSafeInteger(after)) return 'integer'
    const now = new Date()
    set({
      inventory: inventory.map(row => row.productId === data.productId && row.storeId === data.storeId
        ? { ...row, quantity: after, updatedAt: now } : row),
      adjustments: [{ ...data, before, after, id: crypto.randomUUID(), createdAt: now }, ...adjustments],
    })
  },
  draft(input) {
    const parsed = transferSchema.safeParse(input)
    if (!parsed.success) return parsed.error.issues[0].message
    const error = checkTransfer(get().inventory, parsed.data)
    if (error) return error
    set({ transfers: [
      { ...parsed.data, id: crypto.randomUUID(), status: 'draft', createdAt: new Date() }, ...get().transfers,
    ] })
  },
  resolveTransfer(id, status) {
    const { inventory, transfers } = get()
    const transfer = transfers.find(row => row.id === id)
    if (transfer?.status !== 'draft') return 'notDraft'
    const changes = transfers.map(row => row.id === id ? { ...row, status } : row)
    if (status === 'cancelled') {
      set({ transfers: changes })
      return
    }
    const error = checkTransfer(inventory, transfer)
    if (error) return error
    const now = new Date()
    set({
      transfers: changes,
      inventory: inventory.map(row => {
        if (row.productId !== transfer.productId) return row
        if (row.storeId === transfer.storeId) return { ...row, quantity: row.quantity - transfer.quantity, updatedAt: now }
        if (row.storeId === transfer.destinationId) return { ...row, quantity: row.quantity + transfer.quantity, updatedAt: now }
        return row
      }),
    })
  },
}))

export const useInventory = createInventoryStore()
