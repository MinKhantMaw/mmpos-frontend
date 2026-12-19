import assert from 'node:assert/strict'
import test from 'node:test'
import { createSupplierStore } from '../src/features/suppliers/store.ts'
import { filterSuppliers } from '../src/features/suppliers/supplier.ts'
import en from '../src/locales/en/suppliers.json' with { type: 'json' }
import my from '../src/locales/my/suppliers.json' with { type: 'json' }

const input = {
  supplierName: ' Tea Company ', phone: '+95 (9) 000-12345', contactPerson: 'Hla Win',
  email: 'orders@tea.example', city: 'Bago', address: '10 Lake Road', notes: '', status: 'active',
}

test('creating and editing suppliers preserves identity and creation date', () => {
  const state = createSupplierStore().getState
  state().saveSupplier(input)
  const first = state().suppliers[0]
  assert.equal(first.supplierName, 'Tea Company')
  state().saveSupplier({ ...input, supplierName: 'Tea Shop', status: 'inactive' }, first.id)
  const edited = state().suppliers[0]
  assert.deepEqual(edited, { ...first, supplierName: 'Tea Shop', status: 'inactive', updatedAt: edited.updatedAt })
  assert.notEqual(edited.updatedAt, first.updatedAt)
})

test('deleting a supplier leaves the others intact and does not recycle its code', () => {
  const state = createSupplierStore().getState
  const original = state().suppliers
  state().saveSupplier(input)
  const removed = state().suppliers[0]
  state().deleteSupplier(removed.id)
  assert.deepEqual(state().suppliers, original)
  state().saveSupplier(input)
  const records = [...state().suppliers, removed]
  for (const field of ['supplierCode', 'id']) {
    assert.equal(new Set(records.map(row => row[field])).size, records.length)
  }
})

test('search combines trimmed case-insensitive contact and code matches with status', () => {
  const state = createSupplierStore().getState
  state().saveSupplier(input)
  const rows = state().suppliers
  for (const query of [' tea COMPANY ', 'HLA', 'orders@tea', '000-12345', 'bago', 'Lake', rows[0].supplierCode]) {
    assert.deepEqual(filterSuppliers(rows, query, 'active'), [rows[0]])
  }
  assert.deepEqual(filterSuppliers(rows, 'Tea Company', 'inactive'), [])
  assert.deepEqual(filterSuppliers(rows, '', 'all'), rows)
  assert.deepEqual(filterSuppliers(rows, '', 'inactive'), rows.filter(row => row.status === 'inactive'))
})

test('invalid submissions leave the store unchanged; optional contacts and Myanmar digits work', () => {
  const state = createSupplierStore().getState
  const before = state().suppliers
  for (const changes of [{ supplierName: ' ' }, { phone: 'invalid' }, { email: 'not-email' }, { status: 'unknown' }]) {
    assert.throws(() => state().saveSupplier({ ...input, ...changes }), { name: 'ZodError' })
  }
  assert.equal(state().suppliers, before)
  state().saveSupplier({ ...input, phone: '', email: '' })
  state().saveSupplier({ ...input, phone: '၀၉ ၁၂၃၄၅၆၇၈၉', supplierName: 'လက်ဖက်' })
  assert.equal(filterSuppliers(state().suppliers, 'လက်ဖက်', 'all')[0].phone, '၀၉ ၁၂၃၄၅၆၇၈၉')
})

test('supplier changes persist within one store session but do not mutate reload seeds', () => {
  const session = createSupplierStore()
  const first = session.getState().suppliers[0]
  session.getState().deleteSupplier(first.id)
  session.getState().saveSupplier(input)
  assert.equal(session.getState().suppliers[0].supplierName, 'Tea Company')
  const fresh = createSupplierStore().getState().suppliers
  assert.equal(fresh[0].supplierName, first.supplierName)
  assert.equal(filterSuppliers(fresh, 'Tea Company', 'all').length, 0)
})

test('supplier translations have matching keys and interpolation variables', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(my).sort())
  for (const key of Object.keys(en)) {
    assert.match(my[key], /[\u1000-\u109f]/)
    const tokens = text => (text.match(/\{\{\w+\}\}/g) ?? []).sort()
    assert.deepEqual(tokens(my[key]), tokens(en[key]))
  }
})
