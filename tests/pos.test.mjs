import assert from 'node:assert/strict'
import test from 'node:test'
import { discountAmount, matchProduct, preparePayment, totals } from '../src/features/pos/cart.ts'
import { customers, products } from '../src/features/pos/data/catalog.ts'
import { mockServices } from '../src/features/pos/services/mock-services.ts'
import { createPosStore } from '../src/features/pos/store/pos-store.ts'

const item = products[0]
const request = { type: 'percentage', value: '12.5' }

test('search matches names, SKUs and Myanmar barcode digits within the category', () => {
  for (const query of ['water', item.sku.toLowerCase(), '၈၈၅၀၀၀၀၀၀၀၀၁']) {
    assert.ok(matchProduct(item, 'Spring Water', query, 'drinks'))
    assert.ok(!matchProduct(item, 'Spring Water', query, 'food'))
  }
})

test('stock limits apply to every quantity edit and do not silently clamp', () => {
  const state = createPosStore('a', mockServices).getState
  assert.equal(state().setQuantity({ ...item, stock: 0 }, 1), false)
  assert.ok(state().setQuantity(item, 2))
  for (const invalid of [0, -1, 1.5, NaN, item.stock + 1]) {
    assert.equal(state().setQuantity(item, invalid), false)
  }
  assert.equal(totals(state().cart).subtotal, 2n * item.price)
})

test('discounts cannot exceed subtotal and round half up without floating point', () => {
  const percent = value => discountAmount({ type: 'percentage', value }, 105n)
  assert.equal(percent('10'), 11n)
  assert.equal(percent('9.99'), 10n)
  assert.equal(percent('100'), 105n)
  assert.equal(percent('100.00000000000000001'), null)
  for (const value of ['-2', '', '1e2', '0', '106', '2.5']) {
    assert.equal(discountAmount({ type: 'fixed', value }, 105n), null)
  }
})

test('rejection applies nothing and cart changes invalidate the approved request', async () => {
  const state = createPosStore('a', mockServices).getState
  state().setQuantity(item, 1)
  assert.equal(await state().review(request, false), false)
  assert.equal(state().cart.discount, null)
  for (const edit of [
    () => state().setQuantity(item, 2),
    () => state().setQuantity(products[1], 1),
    () => state().remove(products[1].id),
    () => state().selectCustomer(customers[0]),
    () => state().clear(),
  ]) {
    assert.ok(await state().review(request, true))
    assert.ok(state().cart.discount)
    edit()
    assert.equal(state().cart.discount, null)
  }
})

test('checkout rejects unapproved discounts and insufficient cash', async () => {
  const store = createPosStore('a', mockServices)
  const state = store.getState
  state().setQuantity(item, 1)
  assert.equal(await state().checkout('cash', '799'), false)
  assert.equal(preparePayment('cash', '800.5', 800n), null)
  store.setState({ cart: { ...state().cart, discount: { ...request, amount: 100n } } })
  assert.equal(await state().checkout('card', ''), false)
  assert.equal(state().receipt, null)
})

test('a single checkout commits a receipt, resets cart and keeps stock unchanged', async () => {
  const state = createPosStore('a', mockServices).getState
  const stock = item.stock
  state().setQuantity(item, 2)
  state().selectCustomer(customers[0])
  await state().review(request, true)
  const results = await Promise.all([state().checkout('cash', '၂၀၀၀'), state().checkout('cash', '2000')])
  assert.deepEqual(results, [true, false])
  const { receipt, cart } = state()
  assert.equal(receipt.total, 1400n)
  assert.equal(receipt.payment.change, 600n)
  assert.equal(receipt.cart.customer.id, customers[0].id)
  assert.equal(cart.discount, null)
  assert.equal(cart.customer, null)
  assert.equal(cart.lines.length, 0)
  assert.equal(item.stock, stock)
  assert.equal(await mockServices.transactions.save({ ...receipt, order: 'retry' }), receipt)
  const orders = new Set([receipt.order])
  for (const method of ['kbz', 'wave', 'card']) {
    state().dismissReceipt()
    state().setQuantity(item, 1)
    assert.ok(await state().checkout(method, ''))
    assert.deepEqual(state().receipt.payment, { method })
    orders.add(state().receipt.order)
  }
  assert.equal(orders.size, 4)
})

test('a failed payment leaves the cart and approval intact and allows retry', async () => {
  const state = createPosStore('a', {
    ...mockServices,
    payment: { confirm: async () => { throw new Error('Payment unavailable') } },
  }).getState
  state().setQuantity(item, 1)
  await state().review({ type: 'fixed', value: '100' }, true)
  const original = state().cart
  await assert.rejects(state().checkout('card', ''), /Payment unavailable/)
  assert.equal(state().pending, false)
  assert.equal(state().cart, original)
  assert.equal(state().receipt, null)
})
