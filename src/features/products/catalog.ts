import { z } from 'zod'
import type { Product } from '../pos/types.ts'
import { normalizeDigits } from '../pos/cart.ts'
import en from '../../locales/en/dashboard.json' with { type: 'json' }
import my from '../../locales/my/dashboard.json' with { type: 'json' }
import enPos from '../../locales/en/pos.json' with { type: 'json' }
import myPos from '../../locales/my/pos.json' with { type: 'json' }

export interface Category {
  id: string
  name: string
  translatedName?: string
  description: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface CatalogProduct extends Pick<Product, 'id' | 'name' | 'sku' | 'barcode' | 'unit'> {
  translatedName?: string
  description: string
  categoryId: string
  costPrice: bigint
  sellingPrice: bigint
  minimumStockLevel: number
  image?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const english: Record<string, string> = { ...en, ...enPos }
const burmese: Record<string, string> = { ...my, ...myPos }

export function seedName(key: string) {
  return { name: english[key], translatedName: burmese[key] }
}

export const units = ['bottle', 'pack', 'bag', 'piece', 'can'] as const
const required = z.string().trim().min(1, 'required')
const digits = z.string().trim().transform(normalizeDigits).pipe(z.string().regex(/^\d+$/, 'integer'))
export const quantity = digits.transform(Number).refine(Number.isSafeInteger, 'integer')
const price = digits.transform(value => BigInt(value))
const normalize = (value: string) => value.trim().normalize().toLowerCase()

export function categorySchema(categories: Category[], id?: string) {
  return z.object({
    name: required.refine(value => !categories.some(category => category.id !== id &&
      [category.name, category.translatedName].some(name => name && normalize(name) === normalize(value))), 'duplicateName'),
    description: z.string().trim(),
    isActive: z.boolean(),
  })
}

export function productSchema(products: CatalogProduct[], categories: Category[], id?: string) {
  const unique = (field: 'sku' | 'barcode', value: string) =>
    !products.some(product => product.id !== id && normalize(product[field]) === normalize(value))
  return z.object({
    name: required,
    sku: required.refine(value => unique('sku', value), 'duplicateSku'),
    barcode: z.string().trim().transform(normalizeDigits).refine(value => !value || unique('barcode', value), 'duplicateBarcode'),
    categoryId: required.refine(value => categories.some(category => category.id === value), 'required'),
    unit: z.enum(units, { error: 'required' }),
    description: z.string().trim(),
    costPrice: price,
    sellingPrice: price,
    minimumStockLevel: quantity,
    isActive: z.boolean(),
  })
}

export type ProductInput = z.input<ReturnType<typeof productSchema>>
export type CategoryInput = z.input<ReturnType<typeof categorySchema>>
