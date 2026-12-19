export interface Product {
  id: string
  sku: string
  barcode: string
  name: string
  category: 'food' | 'drinks' | 'snacks' | 'household'
  unit: 'bottle' | 'pack' | 'bag' | 'piece' | 'can'
  price: bigint
  stock: number
}

export interface Customer {
  id: string
  name: string
  phone: string
}

export interface CartLine {
  product: Product
  quantity: number
}

export interface DiscountRequest {
  type: 'fixed' | 'percentage'
  value: string
}

export interface ApprovedDiscount extends DiscountRequest {
  amount: bigint
  approvalId: string
  cartId: string
}

export interface Cart {
  id: string
  lines: CartLine[]
  customer: Customer | null
  discount: ApprovedDiscount | null
}

export const methods = ['cash', 'kbz', 'wave', 'card'] as const
export type Method = typeof methods[number]
export type Payment =
  | { method: 'cash'; received: bigint; change: bigint }
  | { method: Exclude<Method, 'cash'> }

export interface Transaction {
  order: string
  storeId: string
  createdAt: Date
  cart: Cart
  subtotal: bigint
  total: bigint
  payment: Payment
}

export interface PosServices {
  products: { list(storeId: string): Promise<{ products: Product[]; customers: Customer[] }> }
  approval: {
    review(cart: Cart, request: DiscountRequest, approve: boolean): Promise<ApprovedDiscount | null>
  }
  payment: { confirm(payment: Payment, total: bigint): Promise<void> }
  transactions: { save(record: Transaction): Promise<Transaction> }
}
