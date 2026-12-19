import { useTranslation } from 'react-i18next'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { formatDateTime, formatMMK, formatNumber } from '@/utils/format'
import type { PurchaseOrder } from './purchase'

export function PurchaseDetails({ order, storeName, close }: {
  order: PurchaseOrder; storeName: string; close: () => void
}) {
  const { t, i18n } = useTranslation('purchases')
  const locale = i18n.language === 'my' ? 'my' : 'en'

  return <Dialog open onOpenChange={close}>
    <DialogContent aria-describedby={undefined} className="min-w-0 gap-4 p-4 wrap-anywhere sm:max-w-xl sm:p-6">
      <DialogTitle className="pe-6">{t('view')} · {order.orderNumber}</DialogTitle>
      <div>
        <p className="font-medium">{order.supplierSnapshot.supplierName} · {order.supplierSnapshot.supplierCode}</p>
        <p className="text-sm text-muted-foreground">{storeName} · {t(`states.${order.status}`)}</p>
        <p className="text-sm text-muted-foreground">{t('date')}: {formatDateTime(order.createdAt, locale)}</p>
      </div>
      <section>
        <h3 className="font-medium">{t('items')}</h3>
        {order.items.map(({ id, productSnapshot: product, quantity, unitCost, lineSubtotal, receivedQuantity }) =>
          <div key={id} className="flex flex-wrap justify-between gap-2 border-b py-3 text-sm">
            <div>
              <p>{locale === 'my' && product.translatedName || product.name} · {product.sku}</p>
              <p className="text-muted-foreground">
                {formatNumber(quantity, locale)} {t(`pos:${product.unit}`)} × {formatMMK(unitCost, locale)}
              </p>
              {receivedQuantity > 0 && <p>{t('receivedQty')}: {formatNumber(receivedQuantity, locale)}</p>}
            </div>
            <span className="font-medium">{formatMMK(lineSubtotal, locale)}</span>
          </div>)}
        <div className="flex flex-wrap justify-between gap-2 pt-3 font-semibold">
          {t('total')}<span>{formatMMK(order.grandTotal, locale)}</span>
        </div>
      </section>
      <section>
        <h3 className="mb-2 font-medium">{t('history')}</h3>
        <ol className="space-y-1 text-sm">
          {order.statusHistory.map(event => <li key={event.id} className="flex flex-wrap justify-between gap-1">
            {t(`states.${event.status}`)}
            <span className="text-muted-foreground">{formatDateTime(event.createdAt, locale)}</span>
          </li>)}
        </ol>
      </section>
      <section>
        <h3 className="font-medium">{t('notes')}</h3>
        <p className="text-sm whitespace-pre-wrap text-muted-foreground">{order.notes || '—'}</p>
      </section>
    </DialogContent>
  </Dialog>
}
