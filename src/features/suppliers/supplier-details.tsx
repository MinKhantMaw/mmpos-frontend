import { useTranslation } from 'react-i18next'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { formatDateTime } from '@/utils/format'
import type { Supplier } from './supplier'

export function SupplierDetails({ supplier, close }: { supplier: Supplier; close: () => void }) {
  const { t, i18n } = useTranslation('suppliers')
  const locale = i18n.language === 'my' ? 'my' : 'en'
  return <Dialog open onOpenChange={close}>
    <DialogContent aria-describedby={undefined} className="min-w-0 wrap-anywhere">
      <DialogTitle className="pe-6">{supplier.supplierName}</DialogTitle>
      <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
        {(['supplierCode', 'status', 'contactPerson', 'phone', 'email', 'city', 'address', 'notes', 'createdAt', 'updatedAt'] as const)
          .map(key => {
            const value = supplier[key]
            return <div key={key} className={key === 'address' || key === 'notes' ? 'col-span-full' : undefined}>
              <dt className="text-sm text-muted-foreground">{t(key)}</dt>
              <dd className="whitespace-pre-wrap">{value instanceof Date ? formatDateTime(value, locale)
                : key === 'status' ? t(supplier.status) : value || '—'}</dd>
            </div>
          })}
      </dl>
    </DialogContent>
  </Dialog>
}
