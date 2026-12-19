import { useState } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useWorkspace } from '@/stores/workspace'
import { DataTable } from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Choice, Editor, Field, InventoryHeader, Status } from './controls'
import { adjustmentTypes, available, type AdjustmentInput, type Transfer } from './inventory'
import { useInventory } from './store'
import { useCatalog } from './use-catalog'

function MovementEditor({ transfer, close }: { transfer: boolean; close: () => void }) {
  const { t, storeOptions, productOptions, number } = useCatalog()
  const { inventory, draft, adjust } = useInventory()
  const currentStore = useWorkspace(state => state.store)
  const [storeId, setStore] = useState(currentStore.id)
  const [destinationId, setDestination] = useState('')
  const [productId, setProduct] = useState('')
  const [type, setType] = useState<AdjustmentInput['type']>('increase')
  const [error, setError] = useState<string>()
  const stock = available(inventory, productId, storeId)
  const source = t(transfer ? 'source' : 'store')
  return (
    <Editor title={t(transfer ? 'addTransfer' : 'addAdjustment')} close={close}
      action={t(transfer ? 'saveDraft' : 'apply')} submit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const input = { storeId, productId, quantity: String(data.get('quantity')), notes: String(data.get('notes')) }
        const issue = transfer ? draft({ ...input, destinationId }) : adjust({ ...input, type, reason: String(data.get('reason')) })
        if (issue) {
          setError(issue)
          return
        }
        toast.success(t('saved'))
        close()
      }}>
      <div className="col-span-full min-w-0">
        <Field id="product" label={t('product')}>
          <Choice id="product" label={t('product')} value={productId} onChange={setProduct} options={productOptions} />
        </Field>
      </div>
      <Field id="store" label={source}>
        <Choice id="store" label={source} value={storeId} onChange={setStore} options={storeOptions} />
      </Field>
      {transfer ? (
        <Field id="destination" label={t('destination')}>
          <Choice id="destination" label={t('destination')} value={destinationId} onChange={setDestination} options={storeOptions} />
        </Field>
      ) : (
        <Field id="type" label={t('type')}>
          <Choice id="type" label={t('type')} value={type} options={adjustmentTypes.map(id => ({ id, label: t(id) }))}
            onChange={value => {
              const selected = adjustmentTypes.find(item => item === value)
              if (selected) setType(selected)
            }} />
        </Field>
      )}
      <Field id="quantity" label={t('amount')}>
        <Input id="quantity" name="quantity" inputMode="numeric" />
        {stock !== undefined && <p className="type-helper">{t('available')}: {number(stock)}</p>}
      </Field>
      {!transfer && <Field id="reason" label={t('reason')}><Input id="reason" name="reason" /></Field>}
      <div className="col-span-full">
        <Field id="notes" label={t('notes')}><Textarea id="notes" name="notes" /></Field>
      </div>
      {error && <p className="col-span-full text-sm text-destructive" role="alert">{t(error)}</p>}
    </Editor>
  )
}

export function Adjustments() {
  const { adjustments } = useInventory()
  const { t, number, date, productOptions, storeOptions } = useCatalog()
  const [open, setOpen] = useState(false)
  return <>
    <InventoryHeader page="adjustments" actions={<Button onClick={() => setOpen(true)}><Plus />{t('addAdjustment')}</Button>} />
    <DataTable label={t('translation:nav.adjustments')} rows={adjustments} rowKey={row => row.id} columns={[
      { id: 'date', header: t('dashboard:date'), className: 'ps-4 py-4', cell: row => date(row.createdAt) },
      { id: 'product', header: t('product'), cell: row => productOptions.find(option => option.id === row.productId)?.label },
      { id: 'store', header: t('store'), cell: row => storeOptions.find(option => option.id === row.storeId)?.label },
      { id: 'type', header: t('type'), cell: row => t(row.type) },
      { id: 'quantity', header: t('amount'), cell: row => number(row.quantity) },
      { id: 'change', header: t('change'), cell: row => `${number(row.before)} → ${number(row.after)}` },
      { id: 'reason', header: t('reason'), cell: row => row.reason },
      { id: 'notes', header: t('notes'), className: 'pe-4', cell: row => row.notes || '—' },
    ]} />
    {open && <MovementEditor transfer={false} close={() => setOpen(false)} />}
  </>
}

export function Transfers() {
  const { transfers, resolveTransfer } = useInventory()
  const { t, date, number, storeOptions, productOptions } = useCatalog()
  const [open, setOpen] = useState(false)
  function resolve(row: Transfer, status: 'completed' | 'cancelled') {
    const error = resolveTransfer(row.id, status)
    if (error) toast.error(t(error))
    else toast.success(t(status))
  }
  return <>
    <InventoryHeader page="transfers" actions={<Button onClick={() => setOpen(true)}><Plus />{t('addTransfer')}</Button>} />
    <DataTable label={t('translation:nav.transfers')} rows={transfers} rowKey={row => row.id} columns={[
      { id: 'date', header: t('dashboard:date'), className: 'ps-4 py-4', cell: row => date(row.createdAt) },
      { id: 'product', header: t('product'), cell: row => productOptions.find(option => option.id === row.productId)?.label },
      { id: 'source', header: t('source'), cell: row => storeOptions.find(option => option.id === row.storeId)?.label },
      { id: 'destination', header: t('destination'), cell: row => storeOptions.find(option => option.id === row.destinationId)?.label },
      { id: 'quantity', header: t('amount'), cell: row => number(row.quantity) },
      { id: 'notes', header: t('notes'), cell: row => row.notes || '—' },
      { id: 'status', header: t('dashboard:status'), cell: row => <Status value={row.status} /> },
      { id: 'actions', header: t('actions'), cell: row => row.status === 'draft' && (
        <div className="flex gap-1 pe-2">
          <Button size="sm" onClick={() => resolve(row, 'completed')}>{t('complete')}</Button>
          <Button size="sm" variant="outline" onClick={() => resolve(row, 'cancelled')}>{t('translation:cancel')}</Button>
        </div>
      ) },
    ]} />
    {open && <MovementEditor transfer close={() => setOpen(false)} />}
  </>
}
