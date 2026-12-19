import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { lineTotal } from '../cart'
import type { Transaction } from '../types'
import { usePosText } from '../use-pos'
import './receipt.css'

interface ReceiptProps {
  receipt: Transaction
  storeName: string
  onClose: () => void
}

export function ReceiptDialog({ receipt, storeName, onClose }: ReceiptProps) {
  const { t, name, money, number, date } = usePosText()
  const { cart, subtotal, total, payment, order, createdAt } = receipt
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="pos-receipt text-sm tabular-nums wrap-anywhere">
        <DialogTitle className="pe-5">{t('receipt')}</DialogTitle>
        <DialogDescription>{t('demo')}</DialogDescription>
        <div>
          <h3 className="type-card-title">{storeName}</h3>
          <p>{t('dashboard:order')}: {order}</p>
          <p>{t('dashboard:date')}: {date(createdAt)}</p>
          <p>{t('dashboard:customer')}: {cart.customer ? name(cart.customer.name) : t('walkIn')}</p>
        </div>
        <ul className="space-y-3 border-y border-dashed py-4">
          {cart.lines.map(line => (
            <li key={line.product.id} className="break-inside-avoid">
              <strong>{name(line.product.name)}</strong>
              <div className="flex flex-wrap justify-between gap-x-2">
                <span>{number(line.quantity)} × {money(line.product.price)}</span>
                <span>{money(lineTotal(line))}</span>
              </div>
            </li>
          ))}
        </ul>
        <div className="space-y-2 break-inside-avoid">
          <div className="flex justify-between gap-2">{t('subtotal')}<span>{money(subtotal)}</span></div>
          <div className="flex justify-between gap-2">{t('approved')}<span>{money(cart.discount?.amount ?? 0n)}</span></div>
          <div className="flex flex-wrap justify-between gap-2 text-lg font-bold">{t('total')}<span>{money(total)}</span></div>
          <div className="flex justify-between gap-2">{t('dashboard:payment')}<span>{name(payment.method)}</span></div>
          {payment.method === 'cash' && <>
            <div className="flex justify-between gap-2">{t('received')}<span>{money(payment.received)}</span></div>
            <div className="flex justify-between gap-2">{t('change')}<span>{money(payment.change)}</span></div>
          </>}
        </div>
        <DialogFooter className="flex-wrap">
          <Button variant="outline" onClick={() => window.print()}><Printer />{t('print')}</Button>
          <Button onClick={onClose}>{t('new')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
