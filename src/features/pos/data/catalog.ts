import type { Customer, Product } from '../types.ts'

export const products: Product[] = [
  { id: '1', sku: 'BEV-104', barcode: '885000000001', name: 'water', category: 'drinks', unit: 'bottle', price: 800n, stock: 32 },
  { id: '2', sku: 'BEV-207', barcode: '885000000002', name: 'coffee', category: 'drinks', unit: 'can', price: 2500n, stock: 16 },
  { id: '3', sku: 'FD-302', barcode: '885000000003', name: 'noodles', category: 'food', unit: 'pack', price: 1200n, stock: 28 },
  { id: '4', sku: 'SN-012', barcode: '885000000004', name: 'chips', category: 'snacks', unit: 'pack', price: 2000n, stock: 14 },
  { id: '5', sku: 'FD-108', barcode: '885000000005', name: 'rice', category: 'food', unit: 'bag', price: 18500n, stock: 3 },
  { id: '6', sku: 'FD-114', barcode: '885000000006', name: 'oil', category: 'food', unit: 'bottle', price: 9500n, stock: 5 },
  { id: '7', sku: 'HH-085', barcode: '885000000007', name: 'soap', category: 'household', unit: 'piece', price: 1750n, stock: 8 },
  { id: '8', sku: 'DA-023', barcode: '885000000008', name: 'milk', category: 'drinks', unit: 'bottle', price: 4500n, stock: 0 },
  { id: '9', sku: 'SN-014', barcode: '885000000009', name: 'cookies', category: 'snacks', unit: 'pack', price: 2350n, stock: 12 },
  { id: '10', sku: 'HH-022', barcode: '885000000010', name: 'tissues', category: 'household', unit: 'pack', price: 1600n, stock: 10 },
  { id: '11', sku: 'FD-006', barcode: '885000000011', name: 'bread', category: 'food', unit: 'pack', price: 2250n, stock: 7 },
  { id: '12', sku: 'BEV-098', barcode: '885000000012', name: 'tea', category: 'drinks', unit: 'bottle', price: 1500n, stock: 20 },
]

export const customers: Customer[] = [
  { id: 'C-001', name: 'su', phone: '09 000 000 101' },
  { id: 'C-002', name: 'min', phone: '09 000 000 102' },
  { id: 'C-003', name: 'may', phone: '09 000 000 103' },
]
