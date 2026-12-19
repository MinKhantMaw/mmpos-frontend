import { useState } from 'react'
import { Banknote, CreditCard, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { preparePayment, totals } from '../cart'
import { methods, type Method } from '../types'
import { usePos, usePosText } from '../use-pos'

export function PaymentDialog({ onClose }: { onClose: () => void }) {
  const { t, name, money } = usePosText()
  const { cart, checkout, pending } = usePos()
  const { total } = totals(cart)
  const [method, setMethod] = useState<Method>('cash')
  const [received, setReceived] = useState('')
  const payment = preparePayment(method, received, total)
  const invalid = received !== '' && !payment

  async function submit() {
    try {
      if (await checkout(method, received)) onClose()
      else toast.error(t('failed'))
    } catch (error) {
      console.error(error)
      toast.error(t('failed'))
    }
  }

  return (
    <Dialog open onOpenChange={() => { if (!pending) onClose() }}>
      <DialogContent showCloseButton={!pending}>
        <DialogTitle>{t('checkout')}</DialogTitle>
        <DialogDescription>{t('demo')}</DialogDescription>
        <div className="flex flex-wrap justify-between gap-2 text-xl font-semibold">{t('total')}<span>{money(total)}</span></div>
        <fieldset disabled={pending} className="space-y-3">
          <legend className="type-label">{t('dashboard:payment')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {methods.map(item => {
              const Icon = item === 'cash' ? Banknote : item === 'card' ? CreditCard : Smartphone
              return (
                <Button key={item} className="min-h-11" variant={item === method ? 'default' : 'outline'}
                  aria-pressed={item === method} onClick={() => setMethod(item)}><Icon />{name(item)}</Button>
              )
            })}
          </div>
          {method === 'cash' && <>
            <Label htmlFor="received">{t('received')}</Label>
            <Input id="received" inputMode="numeric" aria-invalid={invalid} aria-describedby={invalid ? 'cash-error' : undefined}
              value={received} onChange={event => setReceived(event.target.value)} />
            {invalid && <p id="cash-error" role="alert" className="text-sm text-destructive">{t('cashError')}</p>}
            <div aria-live="polite" className="flex flex-wrap justify-between gap-2 font-medium wrap-anywhere">
              {t('change')}<span>{payment?.method === 'cash' ? money(payment.change) : '—'}</span>
            </div>
          </>}
        </fieldset>
        <Button className="h-auto min-h-11 whitespace-normal" disabled={!payment || pending} onClick={submit}>
          {t('confirmPayment', { method: name(method) })}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
