import { z } from 'zod'

export const supplierSchema = z.object({
  supplierName: z.string().trim().min(1, 'required'),
  contactPerson: z.string().trim(),
  phone: z.string().trim().refine(value => !value ||
    (/^\+?[0-9၀-၉ ()-]+$/.test(value) && value.replace(/[^0-9၀-၉]/g, '').length >= 5), 'invalidPhone'),
  email: z.string().trim().refine(value => !value || z.email().safeParse(value).success, 'invalidEmail'),
  address: z.string().trim(),
  city: z.string().trim(),
  notes: z.string().trim(),
  status: z.enum(['active', 'inactive']),
})

export type SupplierInput = z.infer<typeof supplierSchema>

export interface Supplier extends SupplierInput {
  id: string
  supplierCode: string
  createdAt: Date
  updatedAt: Date
}

export function filterSuppliers(rows: Supplier[], query: string, status: string) {
  const term = query.trim().toLowerCase()
  return rows.filter(row => (status === 'all' || row.status === status) &&
    [row.supplierCode, row.supplierName, row.contactPerson, row.phone, row.email, row.city, row.address]
      .some(value => value.toLowerCase().includes(term)))
}
