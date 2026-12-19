import { format } from 'date-fns'
import type { PurchaseOrder } from './purchase.ts'

export const initialFilters = { query: '', supplier: 'all', status: 'all', from: '', to: '' }

export function orderSummary(orders: PurchaseOrder[]) {
  return {
    total: orders.length,
    draft: orders.filter(order => order.status === 'draft').length,
    pending: orders.filter(order => order.status === 'pending').length,
    approved: orders.filter(order => order.status === 'approved').length,
  }
}

export function filterOrders(orders: PurchaseOrder[], filters: typeof initialFilters) {
  const { supplier, status, from, to } = filters
  const query = filters.query.trim().toLowerCase()
  const matches = (text: string) => text.toLowerCase().includes(query)
  return orders.filter(order => {
    if (supplier !== 'all' && order.supplierId !== supplier) return false
    if (status !== 'all' && order.status !== status) return false
    if (from || to) {
      const day = format(order.createdAt, 'yyyy-MM-dd')
      if ((from && day < from) || (to && day > to)) return false
    }
    const { supplierName, supplierCode } = order.supplierSnapshot
    return !query || [order.orderNumber, supplierName, supplierCode].some(matches) ||
      order.items.some(({ productSnapshot: product }) =>
        matches(product.name) || matches(product.sku) || (product.translatedName && matches(product.translatedName)))
  })
}
