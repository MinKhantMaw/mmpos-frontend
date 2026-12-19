import { z } from 'zod'
import { normalizeDigits } from '../pos/cart.ts'
import { quantity } from '../products/catalog.ts'
import { validateDraft, type PurchaseOrder, type PurchaseReferences } from './purchase.ts'

const line = z.object({
  productId: z.string().min(1, 'invalidProduct'),
  quantity: quantity.refine(value => value > 0, 'integer'),
  unitCost: z.string().trim().transform(normalizeDigits)
    .pipe(z.string().regex(/^\d+$/, 'invalidCost')).transform(value => BigInt(value)),
})

const form = z.object({
  storeId: z.string(),
  supplierId: z.string().min(1, 'invalidSupplier'),
  items: z.array(line).min(1, 'itemsRequired'),
  notes: z.string(),
})

export type DraftFields = z.input<typeof form>

export function draftDefaults(storeId: string, order?: PurchaseOrder): DraftFields {
  return {
    storeId: order?.storeId ?? storeId,
    supplierId: order?.supplierId ?? '',
    notes: order?.notes ?? '',
    items: order?.items.map(item => ({
      productId: item.productId, quantity: String(item.quantity), unitCost: String(item.unitCost),
    })) ?? [],
  }
}

export function draftFormSchema(refs: PurchaseReferences) {
  return form.transform((values, ctx) => {
    try {
      return validateDraft(values, refs)
    } catch (error) {
      if (!(error instanceof z.ZodError)) throw error
      for (const issue of error.issues) {
        ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message })
      }
      return z.NEVER
    }
  })
}

export function draftSummary(items: DraftFields['items']) {
  let totalQuantity = 0n
  let grandTotal = 0n
  const subtotals = items.map(item => {
    const result = line.safeParse(item)
    if (!result.success) return null
    const count = BigInt(result.data.quantity)
    const subtotal = count * result.data.unitCost
    totalQuantity += count
    grandTotal += subtotal
    return subtotal
  })
  const incomplete = subtotals.includes(null)
  return {
    subtotals, totalItems: items.filter(item => item.productId).length,
    totalQuantity: incomplete ? null : totalQuantity, grandTotal: incomplete ? null : grandTotal,
  }
}
