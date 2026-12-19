import assert from 'node:assert/strict'
import test from 'node:test'
import { createInventoryStore } from '../src/features/inventory/store.ts'
import {
  filterStock, initialFilters, stockRows, stockStatus, stockSummary,
} from '../src/features/inventory/inventory.ts'
import { products } from '../src/features/pos/data/catalog.ts'
import { stores } from '../src/services/mock/stores.ts'

const storeId = stores[0].id
const destinationId = stores[1].id
const productId = products[0].id
const product = {
  name: 'Black tea', description: '', sku: 'TEA-01', barcode: '', categoryId: 'drinks',
  unit: 'pack', costPrice: '၇၅၀', sellingPrice: '1000', minimumStockLevel: '2', isActive: true,
}
const transfer = { productId, storeId, destinationId, quantity: '4', notes: '' }
const adjustment = { productId, storeId, type: 'increase', reason: 'Count', quantity: '2', notes: '' }

test('catalog edits keep stable IDs, integer prices and independent store records', () => {
  const state = createInventoryStore().getState
  state().saveProduct(product)
  const item = state().products[0]
  assert.equal(item.costPrice, 750n)
  const rows = state().inventory.filter(row => row.productId === item.id)
  assert.deepEqual(rows.map(row => row.storeId), stores.map(store => store.id))
  assert.ok(rows.every(row => row.quantity === 0))
  state().saveProduct({ ...product, sellingPrice: '1500' }, item.id)
  state().toggleProduct(item.id)
  assert.equal(state().products[0].id, item.id)
  assert.equal(state().products[0].sellingPrice, 1500n)
  assert.equal(state().products[0].isActive, false)
  assert.equal(state().inventory.filter(row => row.productId === item.id).length, stores.length)
})

test('catalog rejects duplicate identifiers and missing, negative or fractional inputs', () => {
  const state = createInventoryStore().getState
  for (const invalid of [
    { name: ' ' }, { sku: '' }, { sku: ` ${products[0].sku.toLowerCase()} ` },
    { barcode: products[0].barcode }, { categoryId: '' }, { categoryId: 'unknown' },
    { costPrice: '-1' }, { sellingPrice: '-1' }, { sellingPrice: '1.2' }, { minimumStockLevel: '-2' },
  ]) assert.throws(() => state().saveProduct({ ...product, ...invalid }), { name: 'ZodError' })
  assert.equal(state().products.length, products.length)
})

test('category names are unique and assigned categories cannot be removed', () => {
  const state = createInventoryStore().getState
  const input = { name: 'Fruit', description: '', isActive: true }
  state().saveCategory(input)
  const { id } = state().categories[0]
  for (const name of [' fruit ', 'BEVERAGES', 'အဖျော်ယမကာ', '  ']) {
    assert.throws(() => state().saveCategory({ ...input, name }))
  }
  state().saveCategory({ ...input, name: 'Fresh fruit', isActive: false }, id)
  assert.equal(state().categories[0].name, 'Fresh fruit')
  assert.equal(state().categories[0].isActive, false)
  assert.equal(state().deleteCategory('drinks'), 'assigned')
  state().deleteCategory(id)
  assert.ok(!state().categories.some(row => row.id === id))
})

test('stock filters respect minimum thresholds and product identities', () => {
  assert.deepEqual([0, 1, 3, 4].map(q => stockStatus(q, 3)), ['out', 'low', 'low', 'inStock'])
  const state = createInventoryStore().getState()
  const rows = stockRows(state.products, state.inventory, storeId)
  assert.equal(stockSummary(rows).low, 3)
  assert.equal(stockSummary(rows).out, 1)
  for (const search of ['water', products[0].barcode, products[0].sku]) {
    const found = filterStock(rows, { ...initialFilters, search, category: 'drinks', activity: 'active', status: 'inStock' })
    assert.deepEqual(found.map(row => row.productId), [productId])
  }
  assert.equal(filterStock(rows, { ...initialFilters, category: 'household', status: 'out' }).length, 0)
})

test('invalid adjustments make no changes; exact zero and relative changes affect one store', () => {
  const state = createInventoryStore().getState
  const before = state().inventory
  for (const invalid of [
    { reason: ' ' }, { quantity: '0' }, { storeId: '' }, { productId: 'missing' },
    { type: 'decrease', quantity: '999' }, { type: 'exact', quantity: '-1' },
  ]) assert.ok(state().adjust({ ...adjustment, ...invalid }))
  assert.equal(state().inventory, before)
  assert.equal(state().adjustments.length, 0)
  state().adjust(adjustment)
  state().adjust({ ...adjustment, type: 'decrease', quantity: '1' })
  state().adjust({ ...adjustment, type: 'exact', quantity: '0' })
  assert.deepEqual(state().adjustments.map(row => row.after), [0, 33, 34])
  assert.equal(state().inventory[1], before[1])
  assert.equal(products[0].stock, 32)
})

test('transfers never reserve on draft, cannot complete twice and only move between selected stores', () => {
  const state = createInventoryStore().getState
  const before = state().inventory
  for (const invalid of [{ destinationId: storeId }, { quantity: '0' }, { quantity: '999' }, { destinationId: '' }]) {
    assert.ok(state().draft({ ...transfer, ...invalid }))
  }
  assert.equal(state().transfers.length, 0)
  state().draft(transfer)
  const { id } = state().transfers[0]
  assert.equal(state().inventory, before)
  state().resolveTransfer(id, 'completed')
  assert.equal(state().resolveTransfer(id, 'completed'), 'notDraft')
  assert.equal(state().transfers[0].status, 'completed')
  assert.deepEqual(state().inventory.slice(0, 3).map(row => row.quantity), [28, 24, 14])
})

test('completion rechecks availability; cancelling a draft leaves inventory unchanged', () => {
  const state = createInventoryStore().getState
  state().draft(transfer)
  const { id } = state().transfers[0]
  state().adjust({ ...adjustment, type: 'exact', quantity: '1' })
  const current = state().inventory
  assert.equal(state().resolveTransfer(id, 'completed'), 'insufficient')
  state().resolveTransfer(id, 'cancelled')
  assert.equal(state().transfers[0].status, 'cancelled')
  assert.equal(state().resolveTransfer(id, 'completed'), 'notDraft')
  assert.equal(state().inventory, current)
})
