import { useState } from 'react'
import { Minus, Plus, ShoppingCart, Tag, Trash2, UserRound, X } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { SearchField } from '@/components/shared/search-field'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { lineTotal, normalizeDigits, totals, validQuantity } from '../cart'
import type { CartLine, Customer } from '../types'
import { usePos, usePosText } from '../use-pos'
import { DiscountDialog } from './discount-dialog'
import { PaymentDialog } from './payment-dialog'

function CustomerSelector({ customers }: { customers: Customer[] }) {
  const { cart, selectCustomer } = usePos()
  const { t, name } = usePosText()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const filtered = customers.filter(customer =>
    `${name(customer.name)} ${customer.id} ${customer.phone}`.toLowerCase().replaceAll(' ', '')
      .includes(normalizeDigits(query.toLowerCase()).replaceAll(' ', '')))
  function select(customer: Customer | null) {
    if (cart.discount && cart.customer?.id !== customer?.id) toast.info(t('invalidated'))
    selectCustomer(customer)
    setOpen(false)
  }
  return (
    <div className="flex items-center gap-1">
      <Button variant="outline" className="h-auto min-h-11 min-w-0 flex-1 justify-start text-start"
        onClick={() => { setQuery(''); setOpen(true) }}>
        <UserRound />
        {cart.customer ? <span>{name(cart.customer.name)}<span className="type-helper block">{cart.customer.phone}</span></span> : t('walkIn')}
      </Button>
      {cart.customer && <Button variant="ghost" size="icon" aria-label={t('clearCustomer')} onClick={() => select(null)}><X /></Button>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>{t('chooseCustomer')}</DialogTitle>
          <SearchField placeholder={t('findCustomer')} value={query} onChange={event => setQuery(event.target.value)} />
          <div className="grid gap-1">
            <Button variant="ghost" className="justify-start" onClick={() => select(null)}>{t('walkIn')}</Button>
            {filtered.map(customer => (
              <Button key={customer.id} className="h-auto flex-wrap justify-between py-3" variant="ghost" onClick={() => select(customer)}>
                {name(customer.name)}<span className="type-helper">{customer.phone}</span>
              </Button>
            ))}
            {!filtered.length && <p role="status" className="type-secondary">{t('translation:empty')}</p>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function CartItem({ line }: { line: CartLine }) {
  const { product, quantity } = line
  const { t, name, money, number } = usePosText()
  const { cart, setQuantity, remove } = usePos()
  const [draft, setDraft] = useState<string | null>(null)
  const label = name(product.name)

  function update(next: number) {
    if (!setQuantity(product, next)) toast.error(t('limit'))
    else if (cart.discount && next !== quantity) toast.info(t('invalidated'))
  }

  return (
    <li className="space-y-2 py-3 text-sm">
      <div className="flex justify-between gap-2 font-medium">
        <span>{label}</span><span className="whitespace-nowrap">{money(lineTotal(line))}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="type-helper me-auto">{money(product.price)}</span>
        <Button variant="outline" size="icon-sm" aria-label={t('less', { product: label })}
          disabled={quantity === 1} onClick={() => update(quantity - 1)}><Minus /></Button>
        <Input inputMode="numeric" aria-label={t('quantity', { product: label })} className="h-8 w-12 px-1 text-center"
          value={draft ?? number(quantity)} onFocus={event => event.target.select()}
          onChange={event => setDraft(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') event.currentTarget.blur()
            if (event.key === 'Escape') setDraft(null)
          }}
          onBlur={() => {
            if (draft === null) return
            const input = normalizeDigits(draft.trim())
            if (/^\d+$/.test(input) && validQuantity(product, Number(input))) update(Number(input))
            else toast.error(t('invalidQty', { max: number(product.stock) }))
            setDraft(null)
          }} />
        <Button variant="outline" size="icon-sm" aria-label={t('more', { product: label })}
          disabled={quantity >= product.stock} onClick={() => update(quantity + 1)}><Plus /></Button>
        <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={t('remove', { product: label })}
          onClick={() => {
            remove(product.id)
            if (cart.discount) toast.info(t('invalidated'))
          }}><Trash2 /></Button>
      </div>
    </li>
  )
}

export function CartPanel({ customers }: { customers: Customer[] }) {
  const { cart, clear, removeDiscount, pending } = usePos()
  const { t, money } = usePosText()
  const [dialog, setDialog] = useState<'clear' | 'discount' | 'payment' | null>(null)
  const { subtotal, discount, total } = totals(cart)
  const empty = cart.lines.length === 0
  const close = () => setDialog(null)
  return (
    <Card className="h-full min-h-0 gap-4 overflow-y-auto rounded-none border-0 p-4 shadow-none lg:h-[calc(100dvh-14rem)] lg:min-h-[min(30rem,100dvh-6rem)] lg:rounded-lg lg:border lg:shadow-sm lg:[@media(max-height:36rem)]:gap-2 lg:[@media(max-height:36rem)]:py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 pe-7 lg:pe-0">
        <h2 className="type-card-title flex items-center gap-2"><ShoppingCart className="size-5" />{t('cart')}</h2>
        <Button variant="ghost" size="sm" disabled={empty} className="text-destructive" onClick={() => setDialog('clear')}>
          {t('clear')}
        </Button>
      </div>
      <CustomerSelector customers={customers} />
      {empty ? (
        <div className="type-secondary flex min-h-24 flex-1 flex-col items-center justify-center gap-2 text-center">
          <ShoppingCart className="size-8" strokeWidth={1.5} />{t('emptyCart')}
        </div>
      ) : (
        <ul className="min-h-28 flex-1 divide-y overflow-y-auto overscroll-contain lg:[@media(max-height:36rem)]:min-h-24">
          {cart.lines.map(line => <CartItem key={line.product.id} line={line} />)}
        </ul>
      )}
      <div className="space-y-3 border-t pt-4 text-sm">
        <div className="flex justify-between gap-2"><span>{t('subtotal')}</span>{money(subtotal)}</div>
        {cart.discount ? (
          <div className="flex flex-wrap items-center gap-2 text-success">
            <span className="me-auto">{t('approved')}</span>−{money(discount)}
            <Button size="icon-sm" variant="ghost" aria-label={t('removeDiscount')} onClick={removeDiscount}><X /></Button>
          </div>
        ) : (
          <Button className="w-full border-dashed text-primary" variant="outline" disabled={empty || pending}
            onClick={() => setDialog('discount')}><Tag />{t('discount')}</Button>
        )}
        <div className="flex flex-wrap justify-between gap-2 text-lg font-semibold">
          <span>{t('total')}</span>{money(total)}
        </div>
        <Button className="h-auto min-h-12 w-full text-base" disabled={empty || pending} onClick={() => setDialog('payment')}>
          {t('checkout')}
        </Button>
      </div>
      <ConfirmDialog open={dialog === 'clear'} onOpenChange={close} title={t('clearTitle')} description={t('clearHint')}
        destructive confirmLabel={t('clear')} onConfirm={() => { clear(); close() }} />
      {dialog === 'discount' && <DiscountDialog onClose={close} />}
      {dialog === 'payment' && <PaymentDialog onClose={close} />}
    </Card>
  )
}
