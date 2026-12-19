import type { Cart, CartLine, DiscountRequest, Method, Payment, Product } from './types.ts'

export function matchProduct(product: Product, name: string, query: string, category: string) {
  const search = normalizeDigits(query.trim()).toLowerCase()
  return (!category || category === product.category)
    && [name, product.sku, product.barcode].some(field => field.toLowerCase().includes(search))
}

export function normalizeDigits(value: string) {
  return value.replace(/[၀-၉]/g, digit => String(digit.charCodeAt(0) - 0x1040))
}

export function validQuantity(product: Product, quantity: number) {
  return Number.isSafeInteger(quantity) && quantity > 0 && quantity <= product.stock
}

export function lineTotal({ product, quantity }: CartLine) {
  return product.price * BigInt(quantity)
}

export function totals(cart: Cart) {
  const subtotal = cart.lines.reduce((sum, line) => sum + lineTotal(line), 0n)
  const discount = cart.discount?.amount ?? 0n
  return { subtotal, discount, total: subtotal - discount }
}

export function discountAmount(request: DiscountRequest, subtotal: bigint): bigint | null {
  const input = normalizeDigits(request.value.trim())
  if (request.type === 'fixed') {
    if (!/^\d+$/.test(input)) return null
    const amount = BigInt(input)
    return amount > 0n && amount <= subtotal ? amount : null
  }
  if (!/^\d+(\.\d+)?$/.test(input)) return null
  const [whole, fraction = ''] = input.split('.')
  const numerator = BigInt(whole + fraction)
  const denominator = 100n * 10n ** BigInt(fraction.length)
  if (numerator > denominator) return null
  // Round the exact fractional discount to the nearest kyat, ties up.
  const amount = (subtotal * numerator + denominator / 2n) / denominator
  return amount > 0n ? amount : null
}

export function preparePayment(method: Method, input: string, total: bigint): Payment | null {
  if (total < 0n) return null
  if (method !== 'cash') return { method }
  const value = normalizeDigits(input.trim())
  if (!/^\d+$/.test(value)) return null
  const received = BigInt(value)
  return received >= total ? { method, received, change: received - total } : null
}
