import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ZodError } from 'zod'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { modules } from '@/app/router/navigation'
import { Trail } from '@/app/router/pages'
import { EmptyState } from '@/components/shared/empty-state'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { stores } from '@/services/mock/stores'
import { useWorkspace } from '@/stores/workspace'
import { formatDate } from '@/utils/format'
import { fieldError } from '@/lib/utils'
import { Choice } from '../inventory/controls'
import { useInventory } from '../inventory/store'
import { useCatalog } from '../inventory/use-catalog'
import { useSuppliers, usePurchases } from '../suppliers/store'
import { draftDefaults, draftFormSchema, draftSummary } from './draft-form'
import type { PurchaseDraft, PurchaseOrder } from './purchase'

const listPath = `/${modules.orders[0]}`

export default function PurchaseEditor() {
  const { id } = useParams()
  const { t } = useTranslation('purchases')
  const order = usePurchases(state => id ? state.getOrderById(id) : undefined)
  const title = t(id ? 'edit' : 'create')
  return <>
    <title>{`${title} · ${t('translation:brand')}`}</title>
    <PageHeader title={title} description={order?.orderNumber}
      breadcrumbs={<Trail current={title} group="purchasing" />}
      actions={<Button asChild variant="outline"><Link to={listPath}><ArrowLeft />{t('translation:nav.orders')}</Link></Button>} />
    {id && order?.status !== 'draft'
      ? <EmptyState title={t(order ? 'notDraft' : 'orderNotFound')} />
      : <DraftEditor key={id ?? 'new'} order={order} />}
  </>
}

function DraftEditor({ order }: { order?: PurchaseOrder }) {
  const { t, i18n } = useTranslation('purchases')
  const navigate = useNavigate()
  const { store, selectStore } = useWorkspace()
  const { storeOptions, name, money, number } = useCatalog()
  const products = useInventory(state => state.products)
  const suppliers = useSuppliers(state => state.suppliers)
  const activeSuppliers = suppliers.filter(row => row.status === 'active')
  const activeProducts = products.filter(row => row.isActive)
  const [orderDate] = useState(() => order?.createdAt ?? new Date())
  const saving = useRef(false)
  const { control, register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(draftFormSchema({ suppliers, products })),
    defaultValues: draftDefaults(store.id, order),
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const items = useWatch({ control, name: 'items' })
  const summary = draftSummary(items)
  const itemError = errors.items?.root?.message ?? errors.items?.message
  function save(values: PurchaseDraft) {
    if (saving.current) return
    const destination = stores.find(row => row.id === values.storeId)
    if (!destination) {
      toast.error(t('invalidStore'))
      return
    }
    saving.current = true
    try {
      const purchases = usePurchases.getState()
      if (order) purchases.updateDraft(order.id, values)
      else purchases.createDraft(values)
    } catch (error) {
      saving.current = false
      if (error instanceof ZodError) toast.error(t('invalidDraft'))
      else if (error instanceof Error && ['notDraft', 'orderNotFound'].includes(error.message)) toast.error(t(error.message))
      else throw error
      return
    }
    selectStore(destination)
    toast.success(t('saved'), { position: 'top-center' })
    void navigate(listPath, { replace: true })
  }

  return <form className="min-w-0 space-y-5" noValidate onSubmit={event => void handleSubmit(save)(event)}>
    <Card className="gap-4 p-4 sm:p-6">
      <h2 className="type-card-title">{t('information')}</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {(['storeId', 'supplierId'] as const).map(key => {
          const label = t(key === 'storeId' ? 'store' : 'supplier')
          const options = key === 'storeId' ? storeOptions : activeSuppliers.map(row => ({
            id: row.id, label: `${row.supplierName} · ${row.supplierCode}`,
          }))
          return <div key={key} className="min-w-0 space-y-2">
            <Label htmlFor={key}>{label}</Label>
            <Controller control={control} name={key} render={({ field }) =>
              <Choice id={key} label={label} options={options} onChange={field.onChange} invalid={!!errors[key]}
                value={options.some(option => option.id === field.value) ? field.value : ''} />} />
            {errors[key]?.message && <p id={`${key}-error`} role="alert" className="text-sm text-destructive">{t(errors[key].message)}</p>}
          </div>
        })}
        <div className="space-y-2">
          <Label htmlFor="order-date">{t('date')}</Label>
          <Input id="order-date" readOnly value={formatDate(orderDate, i18n.language === 'my' ? 'my' : 'en')} />
        </div>
      </div>
      {!activeSuppliers.length && <EmptyState title={t('noSuppliers')} />}
    </Card>
    <Card className="gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="type-card-title">{t('items')}</h2>
        <Button type="button" variant="outline" disabled={!activeProducts.some(row =>
          !items.some(item => item.productId === row.id)) || items.some(item => !item.productId)}
          onClick={() => append({ productId: '', quantity: '1', unitCost: '' })}><Plus />{t('addItem')}</Button>
      </div>
      {!fields.length && (!activeProducts.length || !itemError) &&
        <EmptyState title={t(activeProducts.length ? 'itemsRequired' : 'noProducts')} />}
      {fields.map((row, index) => {
        const item = items[index]
        const product = activeProducts.find(option => option.id === item?.productId)
        const options = activeProducts.filter(option => !items.some((line, i) =>
          i !== index && line.productId === option.id))
        const subtotal = summary.subtotals[index]
        const prefix = `items.${index}` as const
        const rowErrors = errors.items?.[index]
        const invalidProduct = !!rowErrors?.productId || (!!item?.productId && !product)
        return <fieldset key={row.id} className="grid min-w-0 grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4 xl:grid-cols-[minmax(12rem,2fr)_1fr_1fr_1.2fr_auto]">
          <legend className="sr-only">{t('line', { index: number(index + 1) })}</legend>
          <div className="col-span-2 min-w-0 space-y-2 xl:col-span-1">
            <Label htmlFor={prefix}>{t('product')}</Label>
            <Controller control={control} name={`${prefix}.productId`} render={({ field }) =>
              <Choice id={prefix} label={t('product')} invalid={invalidProduct} value={product ? field.value : ''}
                options={options.map(option => ({ id: option.id, label: `${name(option)} · ${option.sku}` }))}
                onChange={id => {
                  const selected = options.find(option => option.id === id)
                  if (!selected || id === field.value) return
                  field.onChange(id)
                  setValue(`${prefix}.unitCost`, String(selected.costPrice), { shouldValidate: true })
                }} />} />
            {product && <p className="text-xs text-muted-foreground wrap-anywhere">
              {t('inventory:sku')}: {product.sku} · {t('inventory:unit')}: {t(`pos:${product.unit}`)}
            </p>}
            {invalidProduct && <p id={`${prefix}-error`} role="alert" className="text-sm text-destructive">{t('invalidProduct')}</p>}
          </div>
          {(['quantity', 'unitCost'] as const).map(key => <div key={key} className="min-w-0 space-y-2">
            <Label htmlFor={`${prefix}.${key}`}>{t(key)}</Label>
            <Input id={`${prefix}.${key}`} inputMode="numeric" {...register(`${prefix}.${key}`)}
              {...fieldError(`${prefix}.${key}`, !!rowErrors?.[key])} />
            {rowErrors?.[key] && <p id={`${prefix}.${key}-error`} role="alert" className="text-sm text-destructive">
              {t(key === 'quantity' ? 'invalidQuantity' : 'invalidCost')}
            </p>}
          </div>)}
          <div className="min-w-0 space-y-2 sm:col-span-3 xl:col-span-1">
            <p className="text-sm text-muted-foreground">{t('subtotal')}</p>
            <p className="font-medium wrap-anywhere tabular-nums">{subtotal == null ? '—' : money(subtotal)}</p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="self-center justify-self-end text-destructive"
            aria-label={t('remove', { index: number(index + 1) })} onClick={() => remove(index)}><Trash2 /></Button>
        </fieldset>
      })}
      {itemError && <p role="alert" className="text-sm text-destructive">{t(itemError)}</p>}
    </Card>
    <Card className="grid min-w-0 gap-5 p-4 sm:p-6 lg:grid-cols-2">
      <div className="min-w-0 space-y-2">
        <Label htmlFor="notes">{t('notes')}</Label>
        <Textarea id="notes" {...register('notes')} />
      </div>
      <div className="min-w-0 space-y-3">
        <h2 className="type-card-title">{t('orderSummary')}</h2>
        <dl aria-live="polite" className="space-y-2 text-sm tabular-nums">
          <div className="flex justify-between gap-2"><dt>{t('totalItems')}</dt><dd>{number(summary.totalItems)}</dd></div>
          <div className="flex justify-between gap-2"><dt>{t('totalQuantity')}</dt>
            <dd>{summary.totalQuantity === null ? '—' : number(summary.totalQuantity)}</dd></div>
          <div className="flex flex-wrap justify-between gap-2 border-t pt-3 text-base font-semibold">
            <dt>{t('total')}</dt><dd className="text-primary wrap-anywhere">{summary.grandTotal === null ? '—' : money(summary.grandTotal)}</dd>
          </div>
        </dl>
        <Button type="submit" className="w-full" disabled={isSubmitting}><Save />{t('save')}</Button>
      </div>
    </Card>
  </form>
}
