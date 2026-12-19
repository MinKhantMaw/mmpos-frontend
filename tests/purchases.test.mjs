import assert from 'node:assert/strict'
import test from 'node:test'
import { createPurchaseStore } from '../src/features/purchases/store.ts'
import { canTransition, transition } from '../src/features/purchases/purchase.ts'
import { createSupplierStore, usePurchases, useSuppliers } from '../src/features/suppliers/store.ts'
import { createInventoryStore } from '../src/features/inventory/store.ts'
import { stockRows, stockSummary } from '../src/features/inventory/inventory.ts'
import { products as posProducts } from '../src/features/pos/data/catalog.ts'
import { stores } from '../src/services/mock/stores.ts'
import { formatMMK } from '../src/utils/format.ts'
import { filterOrders, initialFilters, orderSummary } from '../src/features/purchases/order-list.ts'
import { draftDefaults, draftFormSchema, draftSummary } from '../src/features/purchases/draft-form.ts'
import en from '../src/locales/en/purchases.json' with { type: 'json' }
import my from '../src/locales/my/purchases.json' with { type: 'json' }

function setup() {
  const inventory = createInventoryStore().getState
  const suppliers = createSupplierStore().getState
  const state = createPurchaseStore(() => ({
    suppliers: suppliers().suppliers, products: inventory().products,
  })).getState
  const input = {
    supplierId: suppliers().suppliers[0].id, storeId: stores[0].id, notes: ' Restock ',
    items: [{ productId: '8', quantity: 10, unitCost: 3400n }],
  }
  return { inventory, suppliers, state, input }
}

test('editor loads draft destination, lines and notes, and saves exact cost overrides without inventory writes', () => {
  const { state, inventory, suppliers, input } = setup()
  const before = structuredClone({ products: inventory().products, stock: inventory().inventory })
  const schema = draftFormSchema({ suppliers: suppliers().suppliers, products: inventory().products })
  const fields = draftDefaults(input.storeId)
  assert.equal(fields.storeId, input.storeId)
  fields.supplierId = input.supplierId
  fields.notes = 'Delivery'
  fields.items = [
    { productId: '8', quantity: '၃', unitCost: '9007199254740993' },
    { productId: '1', quantity: '2', unitCost: '၅၀၀' },
  ]
  const preview = draftSummary(fields.items)
  assert.deepEqual(preview, {
    totalItems: 2, totalQuantity: 5n, grandTotal: 27021597764223979n, subtotals: [27021597764222979n, 1000n],
  })
  const created = state().createDraft(schema.parse(fields))
  assert.equal(created.grandTotal, preview.grandTotal)
  assert.match(formatMMK(created.grandTotal), /27,021,597,764,223,979/)
  const loaded = draftDefaults(stores[1].id, created)
  assert.deepEqual(loaded, { ...fields, items: [
    { productId: '8', quantity: '3', unitCost: '9007199254740993' },
    { productId: '1', quantity: '2', unitCost: '500' },
  ] })
  loaded.items.splice(0, 1)
  loaded.items[0].unitCost = '0'
  const updated = state().updateDraft(created.id, schema.parse(loaded))
  assert.equal(updated.grandTotal, 0n)
  assert.equal(updated.orderNumber, created.orderNumber)
  assert.equal(updated.statusHistory, created.statusHistory)
  assert.deepEqual({ products: inventory().products, stock: inventory().inventory }, before)
})

test('editor rejects incomplete lines, invalid references and duplicates before saving', () => {
  const { state, inventory, suppliers, input } = setup()
  const schema = draftFormSchema({ suppliers: suppliers().suppliers, products: inventory().products })
  const line = { productId: '1', quantity: '1', unitCost: '550' }
  const before = state().orders
  for (const change of [
    { storeId: '' }, { supplierId: '' }, { supplierId: 'unknown' }, { items: [] }, { items: [line, line] },
    ...[{ productId: '' }, { productId: 'invalid' }, { quantity: '0' }, { quantity: '9007199254740992' },
      { quantity: '1.2' }, { unitCost: '' }, { unitCost: '-1' }, { unitCost: '1e3' }, { unitCost: '3.4' }]
      .map(value => ({ items: [{ ...line, ...value }] })),
  ]) {
    assert.throws(() => state().createDraft(schema.parse({ ...input, items: [line], ...change })), { name: 'ZodError' })
  }
  assert.equal(state().orders, before)
  assert.equal(draftSummary([line, { ...line, unitCost: '' }]).grandTotal, null)
})

test('order cards count the selected store and follow order changes', () => {
  const { state, input } = setup()
  const summary = () => orderSummary(state().getOrdersByStore(input.storeId))
  assert.deepEqual(summary(), { total: 2, draft: 1, pending: 0, approved: 0 })
  const { id } = state().createDraft(input)
  state().submitOrder(id)
  assert.deepEqual(summary(), { total: 3, draft: 1, pending: 1, approved: 0 })
  state().approveOrder(id)
  assert.deepEqual(summary(), { total: 3, draft: 1, pending: 0, approved: 1 })
})

test('order search combines snapshot fields, supplier, status and inclusive local dates', () => {
  const { state } = setup()
  const orders = state().orders
  const order = { ...orders[0], createdAt: new Date(2026, 0, 2, 23, 59) }
  const rows = [order, ...orders.slice(1)]
  const filters = { query: '', supplier: order.supplierId, status: 'draft', from: '2026-01-02', to: '2026-01-02' }
  const product = order.items[1].productSnapshot
  for (const query of [' po-000001 ', 'golden delta', 'sup-0001', product.name, product.translatedName, 'sn-012']) {
    assert.deepEqual(filterOrders(rows, { ...filters, query }), [order])
  }
  for (const change of [{ status: 'received' }, { supplier: orders[1].supplierId }, { query: 'unknown' },
    { from: '2026-01-03', to: '' }, { from: '', to: '2026-01-01' }]) {
    assert.deepEqual(filterOrders(rows, { ...filters, ...change }), [])
  }
  assert.deepEqual(filterOrders(rows, initialFilters), rows)
})

test('purchase translations cover both languages and every order status', () => {
  for (const section of [undefined, 'states', 'summary', 'action', 'confirm', 'success']) {
    assert.deepEqual(Object.keys(section ? en[section] : en).sort(), Object.keys(section ? my[section] : my).sort())
  }
  for (const order of setup().state().orders) assert.match(my.states[order.status], /[\u1000-\u109f]/)
})

test('mock orders cover all statuses and resolve existing store, product and supplier IDs', () => {
  const { state, suppliers, inventory } = setup()
  assert.deepEqual(new Set(state().orders.map(row => row.status)),
    new Set(['draft', 'pending', 'approved', 'partially_received', 'received', 'cancelled']))
  for (const order of state().orders) {
    assert.ok(stores.some(store => store.id === order.storeId))
    assert.ok(suppliers().suppliers.some(row => row.id === order.supplierId && row.status === 'active'))
    assert.equal(order.statusHistory.at(-1).status, order.status)
    for (const item of order.items) {
      assert.ok(inventory().products.some(row => row.id === item.productId && row.isActive))
      assert.ok(item.receivedQuantity >= 0 && item.receivedQuantity <= item.quantity)
      if (order.status === 'received') assert.equal(item.receivedQuantity, item.quantity)
    }
  }
})

test('draft IDs and numbers are unique; editing preserves identity and recalculates exact MMK totals', () => {
  const { state, input } = setup()
  const first = state().createDraft(input)
  const second = state().createDraft(input)
  assert.notEqual(first.id, second.id)
  assert.equal(new Set(state().orders.map(row => row.orderNumber)).size, state().orders.length)
  assert.equal(first.notes, 'Restock')
  assert.equal(formatMMK(first.grandTotal), formatMMK(34000n))
  const edited = state().updateDraft(first.id, {
    ...input, storeId: stores[1].id, items: [
      ...input.items, { productId: '1', quantity: 3, unitCost: 9007199254740993n },
      { productId: '2', quantity: 1, unitCost: 0n },
    ],
  })
  assert.equal(edited.orderNumber, first.orderNumber)
  assert.equal(edited.createdAt, first.createdAt)
  assert.equal(edited.items[0].id, first.items[0].id)
  assert.equal(edited.items[1].lineSubtotal, 27021597764222979n)
  assert.equal(edited.grandTotal, 27021597764256979n)
  assert.equal(state().getOrderById(first.id), edited)
  assert.ok(state().getOrdersByStore(stores[1].id).includes(edited))
  assert.ok(!state().getOrdersByStore(stores[0].id).includes(edited))
})

test('unknown or inactive references, duplicate lines and invalid quantities or costs fail atomically', () => {
  const { input, state, suppliers, inventory } = setup()
  const draft = state().createDraft(input)
  const before = state().orders
  inventory().toggleProduct('1')
  const invalidLines = [
    { productId: 'unknown' }, { productId: '1' }, { quantity: 0 }, { quantity: -1 },
    { quantity: 1.5 }, { quantity: Number.MAX_SAFE_INTEGER + 1 }, { unitCost: -1n }, { unitCost: 1.5 },
  ]
  for (const change of [
    { supplierId: 'unknown' }, { supplierId: suppliers().suppliers.find(row => row.status === 'inactive').id },
    { storeId: 'unknown' }, { items: [...input.items, ...input.items] },
    ...invalidLines.map(line => ({ items: [{ ...input.items[0], ...line }] })),
  ]) {
    assert.throws(() => state().createDraft({ ...input, ...change }), { name: 'ZodError' })
    assert.throws(() => state().updateDraft(draft.id, { ...input, ...change }), { name: 'ZodError' })
  }
  assert.equal(state().orders, before)
})

test('submission requires items and rechecks live references, as does approval', () => {
  const { input, state, suppliers, inventory } = setup()
  const { id } = state().createDraft({ ...input, items: [] })
  assert.throws(() => state().submitOrder(id), /itemsRequired/)
  state().updateDraft(id, input)
  inventory().toggleProduct('8')
  assert.throws(() => state().submitOrder(id), /invalidProduct/)
  inventory().toggleProduct('8')
  state().submitOrder(id)
  suppliers().saveSupplier({ ...suppliers().suppliers[0], status: 'inactive' }, input.supplierId)
  assert.throws(() => state().approveOrder(id), /invalidSupplier/)
  assert.equal(state().getOrderById(id).status, 'pending')
  assert.equal(state().cancelOrder(id).status, 'cancelled')
})

test('master data changes do not rewrite retained supplier and product snapshots', () => {
  const { input, state, suppliers, inventory } = setup()
  const { id } = state().createDraft(input)
  const supplier = suppliers().suppliers[0]
  const product = inventory().products.find(row => row.id === '8')
  suppliers().saveSupplier({ ...supplier, supplierName: 'New name' }, supplier.id)
  inventory().saveProduct({
    ...product, name: 'New milk', costPrice: '10', sellingPrice: '15', minimumStockLevel: '1',
  }, product.id)
  state().updateDraft(id, { ...input, notes: 'New note' })
  const submitted = state().submitOrder(id)
  assert.equal(submitted.supplierSnapshot.supplierName, supplier.supplierName)
  assert.equal(submitted.items[0].productSnapshot.name, product.name)
  assert.equal(submitted.items[0].unitCost, 3400n)
  const history = state().getOrdersByStore(input.storeId)
  const search = query => filterOrders(history, { ...initialFilters, status: 'pending', query })
  assert.deepEqual(search(product.name), [submitted])
  assert.deepEqual(search(supplier.supplierName), [submitted])
  assert.deepEqual(search('New milk'), [])
  assert.deepEqual(search('New name'), [])
  assert.deepEqual(search(submitted.orderNumber)[0].statusHistory.map(event => event.status), ['draft', 'pending'])
})

test('only drafts can be edited; invalid and repeated transitions preserve history', () => {
  const { state, input } = setup()
  const before = state().orders
  for (const order of before) {
    const { id, status } = order
    if (status !== 'draft') {
      assert.throws(() => state().updateDraft(id, input), /notDraft/)
      assert.throws(() => state().submitOrder(id), /invalidTransition/)
    }
    if (status !== 'pending') assert.throws(() => state().approveOrder(id), /invalidTransition/)
    if (['partially_received', 'received', 'cancelled'].includes(status)) {
      assert.throws(() => state().cancelOrder(id), /invalidTransition/)
    }
  }
  assert.throws(() => state().submitOrder('missing'), /orderNotFound/)
  assert.equal(state().orders, before)
  const cancelled = state().cancelOrder(state().createDraft(input).id)
  assert.deepEqual(cancelled.statusHistory.map(row => row.status), ['draft', 'cancelled'])
})

test('workflow actions match each status and prevent approved cancellation after any receipt', () => {
  const { state, inventory, suppliers } = setup()
  const expected = {
    draft: ['pending', 'cancelled'], pending: ['approved', 'cancelled'], approved: ['cancelled'],
    partially_received: [], received: [], cancelled: [],
  }
  for (const order of state().orders) {
    const targets = ['pending', 'approved', 'cancelled'].filter(target => canTransition(order, target))
    assert.deepEqual(targets, expected[order.status])
  }
  const approved = state().orders.find(row => row.status === 'approved')
  const started = { ...approved, items: [...approved.items, { ...approved.items[0], receivedQuantity: 1 }] }
  assert.equal(canTransition(started, 'cancelled'), false)
  assert.throws(() => transition(started, 'cancelled', {
    suppliers: suppliers().suppliers, products: inventory().products,
  }), /invalidTransition/)
  assert.equal(started.statusHistory.at(-1).status, 'approved')
})

test('each eligible action appends one history entry; duplicate commands never change stock or history', () => {
  const { state, input, inventory } = setup()
  const stock = structuredClone(inventory().inventory)
  for (const steps of [[], ['submitOrder'], ['submitOrder', 'approveOrder']]) {
    const { id } = state().createDraft(input)
    const history = ['draft']
    for (const command of [...steps, 'cancelOrder']) {
      const result = state()[command](id)
      history.push({ submitOrder: 'pending', approveOrder: 'approved', cancelOrder: 'cancelled' }[command])
      assert.deepEqual(result.statusHistory.map(row => row.status), history)
      assert.equal(result.updatedAt, result.statusHistory.at(-1).createdAt)
      assert.throws(() => state()[command](id), /invalidTransition/)
      assert.equal(state().getOrderById(id), result)
      assert.deepEqual(inventory().inventory, stock)
    }
  }
})

test('purchase operations and history preserve product stock, movements and valuation at every store', () => {
  const { state, input, inventory } = setup()
  const before = inventory()
  function inventoryValues() {
    const { products, inventory: records, adjustments, transfers } = inventory()
    return {
      products, records, adjustments, transfers, posProducts,
      summaries: stores.map(store => stockSummary(stockRows(products, records, store.id))),
    }
  }
  const snapshot = structuredClone(inventoryValues())
  function verifyStock() {
    assert.equal(inventory(), before)
    assert.deepEqual(inventoryValues(), snapshot)
  }
  const { id } = state().createDraft(input)
  verifyStock()
  state().updateDraft(id, { ...input, items: [{ ...input.items[0], quantity: 24 }] })
  verifyStock()
  state().submitOrder(id)
  verifyStock()
  state().approveOrder(id)
  verifyStock()
  const cancelled = state().cancelOrder(id)
  verifyStock()
  const history = filterOrders(state().getOrdersByStore(input.storeId), {
    ...initialFilters, query: cancelled.orderNumber, status: 'cancelled',
  })
  assert.equal(history.length, 1)
  assert.equal(history[0], cancelled)
  verifyStock()
  assert.deepEqual(cancelled.statusHistory.map(row => row.status), ['draft', 'pending', 'approved', 'cancelled'])
})

test('the application blocks deletion for historical and new references but allows unused suppliers', () => {
  const suppliers = useSuppliers.getState
  const purchases = usePurchases.getState
  const historical = purchases().orders.find(row => row.status === 'received')
  assert.equal(suppliers().deleteSupplier(historical.supplierId), 'supplierInUse')
  suppliers().saveSupplier({ ...suppliers().suppliers[0], supplierName: 'New vendor' })
  const { id } = suppliers().suppliers[0]
  const order = purchases().createDraft({ supplierId: id, storeId: stores[0].id, items: [] })
  assert.equal(suppliers().deleteSupplier(id), 'supplierInUse')
  purchases().cancelOrder(order.id)
  assert.equal(suppliers().deleteSupplier(id), 'supplierInUse')
  assert.ok(suppliers().suppliers.some(row => row.id === id))
  suppliers().saveSupplier({ ...suppliers().suppliers[0], supplierName: 'Unused vendor' })
  const unused = suppliers().suppliers[0].id
  suppliers().deleteSupplier(unused)
  assert.ok(!suppliers().suppliers.some(row => row.id === unused))
})
