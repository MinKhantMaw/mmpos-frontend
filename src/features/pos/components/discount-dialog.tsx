import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { discountAmount, totals } from '../cart'
import type { DiscountRequest } from '../types'
import { usePos, usePosText } from '../use-pos'

export function DiscountDialog({ onClose }: { onClose: () => void }) {
  const { cart, review, pending } = usePos()
  const { t, money } = usePosText()
  const [request, setRequest] = useState<DiscountRequest>({ type: 'fixed', value: '' })
  const [reviewing, setReviewing] = useState(false)
  const { subtotal } = totals(cart)
  const amount = discountAmount(request, subtotal)
  const invalid = request.value !== '' && amount === null

  async function decide(approve: boolean) {
    try {
      const approved = await review(request, approve)
      if (approved) toast.success(t('approved'))
      else toast.error(t('rejected'))
      onClose()
    } catch (error) {
      console.error(error)
      toast.error(t('translation:error'))
    }
  }

  return (
    <Dialog open onOpenChange={() => { if (!pending) onClose() }}>
      <DialogContent showCloseButton={!pending}>
        <DialogTitle className="pe-5" aria-live="polite">{t(reviewing ? 'manager' : 'discount')}</DialogTitle>
        <DialogDescription>{t(reviewing ? 'mockApproval' : 'requiresApproval')}</DialogDescription>
        <div className="flex flex-wrap justify-between font-medium">{t('subtotal')}<span>{money(subtotal)}</span></div>
        {reviewing && amount !== null ? (
          <>
            <div className="rounded-lg bg-muted p-4">
              <p>{t(request.type)}{request.type === 'percentage' && ` · ${request.value}%`}</p>
              <strong className="text-xl">{money(amount)}</strong>
            </div>
            <DialogFooter>
              <Button variant="outline" disabled={pending} onClick={() => decide(false)}>{t('reject')}</Button>
              <Button disabled={pending} onClick={() => decide(true)}><ShieldCheck />{t('approve')}</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {(['fixed', 'percentage'] as const).map(type => (
                <Button key={type} aria-pressed={request.type === type} variant={request.type === type ? 'default' : 'outline'}
                  onClick={() => setRequest({ type, value: '' })}>{t(type)}</Button>
              ))}
            </div>
            <Label htmlFor="discount-value">{t(request.type)}</Label>
            <Input id="discount-value" inputMode={request.type === 'fixed' ? 'numeric' : 'decimal'}
              value={request.value} aria-invalid={invalid} aria-describedby={invalid ? 'discount-error' : undefined}
              onChange={event => setRequest({ ...request, value: event.target.value })} />
            {invalid && <p id="discount-error" role="alert" className="text-sm text-destructive">{t(request.type === 'fixed' ? 'fixedError' : 'percentError')}</p>}
            <Button disabled={amount === null} onClick={() => setReviewing(true)}>{t('request')}</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
