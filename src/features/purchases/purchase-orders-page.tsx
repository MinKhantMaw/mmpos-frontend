import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { ZodError } from 'zod'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ClipboardCheck, ClipboardList, Clock, Eye, FilePenLine, Pencil, Plus } from 'lucide-react'
import { Trail } from '@/app/router/pages'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { DataTable } from '@/components/shared/data-table'
import { PageHeader } from '@/components/shared/page-header'
import { SearchField } from '@/components/shared/search-field'
import { StatCard } from '@/components/shared/stat-card'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useWorkspace } from '@/stores/workspace'
import { formatDate, formatDateTime, formatMMK, formatNumber } from '@/utils/format'
import { usePurchases } from '../suppliers/store'
import { canTransition, type PurchaseOrder, type PurchaseOrderStatus, type WorkflowTarget } from './purchase'
import { filterOrders, initialFilters, orderSummary } from './order-list'
import { PurchaseDetails } from './purchase-details'

const tones = {
  draft: 'neutral', pending: 'warning', approved: 'info',
  partially_received: 'warning', received: 'success', cancelled: 'error',
} as const satisfies Record<PurchaseOrderStatus, string>

const actions = [
  { target: 'pending', operation: 'submitOrder' },
  { target: 'approved', operation: 'approveOrder' },
  { target: 'cancelled', operation: 'cancelOrder' },
] as const satisfies readonly { target: WorkflowTarget; operation: 'submitOrder' | 'approveOrder' | 'cancelOrder' }[]

type Confirmation = { order: PurchaseOrder; action: typeof actions[number] }

function WorkflowConfirmation({ order, action, storeName, close }: Confirmation & { storeName: string; close: () => void }) {
  const { t, i18n } = useTranslation('purchases')
  const processing = useRef(false)
  const { target } = action
  const label = t(`action.${target}`)

  function confirm() {
    if (processing.current) return
    processing.current = true
    const state = usePurchases.getState()
    try {
      if (state.getOrderById(order.id) !== order) {
        toast.error(t('orderChanged'))
        return
      }
      state[action.operation](order.id)
      toast.success(t(`success.${target}`, { number: order.orderNumber }))
    } catch (error) {
      if (error instanceof ZodError) toast.error(t(error.issues[0].message))
      else if (error instanceof Error && error.message === 'invalidTransition') toast.error(t('orderChanged'))
      else throw error
    } finally {
      close()
    }
  }

  return <ConfirmDialog open title={t(`confirm.${target}`, { number: order.orderNumber })}
    description={t('confirmationDetails', {
      supplier: order.supplierSnapshot.supplierName, store: storeName,
      total: formatMMK(order.grandTotal, i18n.language === 'my' ? 'my' : 'en'),
    })}
    confirmLabel={label} cancelLabel={t('back')} destructive={target === 'cancelled'}
    onOpenChange={close} onConfirm={confirm} />
}

export default function PurchaseOrdersPage() {
  const store = useWorkspace(state => state.store)
  return <StoreOrders key={store.id} store={store} />
}

export function PurchaseHistoryPage() {
  const store = useWorkspace(state => state.store)
  return <StoreOrders key={store.id} store={store} readOnly />
}

function StoreOrders({ store, readOnly = false }: { store: { id: string; name: string }; readOnly?: boolean }) {
  const { t, i18n } = useTranslation('purchases')
  const locale = i18n.language === 'my' ? 'my' : 'en'
  const storeName = t(`translation:stores.${store.name}`)
  const title = t(readOnly ? 'translation:nav.purchases' : 'translation:nav.orders')
  const orders = usePurchases(state => state.orders).filter(order => order.storeId === store.id)
  const summary = orderSummary(orders)
  const suppliers = new Map(orders.map(order => [order.supplierId, order.supplierSnapshot]))
  const [filters, setFilters] = useState(initialFilters)
  const [selectedId, setSelectedId] = useState<string>()
  const [confirmation, setConfirmation] = useState<Confirmation>()
  const selected = orders.find(order => order.id === selectedId)
  const invalidRange = !!filters.from && !!filters.to && filters.from > filters.to

  return <>
    <title>{`${title} · ${t('translation:brand')}`}</title>
    <PageHeader title={title} description={t(readOnly ? 'historyIntro' : 'intro', { store: storeName })}
      breadcrumbs={<Trail current={title} group="purchasing" />}
      actions={!readOnly && <Button asChild><Link to="new"><Plus />{t('new')}</Link></Button>} />
    {!readOnly && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {([['total', ClipboardList], ['draft', FilePenLine], ['pending', Clock], ['approved', ClipboardCheck]] as const)
        .map(([key, Icon]) => <StatCard key={key} label={t(`summary.${key}`)} icon={<Icon className="size-4" />}
          value={formatNumber(summary[key], locale)} />)}
    </div>}
    <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className="min-w-0 sm:col-span-2">
        <SearchField className="bg-card" placeholder={t('search')} value={filters.query}
          onChange={event => setFilters({ ...filters, query: event.target.value })} />
      </div>
      <Select value={filters.supplier} onValueChange={supplier => setFilters({ ...filters, supplier })}>
        <SelectTrigger aria-label={t('supplier')} className="w-full min-w-0 bg-card"><SelectValue /></SelectTrigger>
        <SelectContent position="popper" className="max-w-[90vw]">
          <SelectItem value="all">{t('allSuppliers')}</SelectItem>
          {Array.from(suppliers, ([id, supplier]) => <SelectItem key={id} value={id}>
            {supplier.supplierName} · {supplier.supplierCode}
          </SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={filters.status} onValueChange={status => setFilters({ ...filters, status })}>
        <SelectTrigger aria-label={t('status')} className="w-full min-w-0 bg-card"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('allStatuses')}</SelectItem>
          {Object.keys(tones).map(status => <SelectItem key={status} value={status}>{t(`states.${status}`)}</SelectItem>)}
        </SelectContent>
      </Select>
      {(['from', 'to'] as const).map(key => <div key={key} className="flex min-w-0 items-center gap-2">
        <Label htmlFor={key}>{t(key)}</Label>
        <Input type="date" id={key} className="min-w-0 bg-card" value={filters[key]} aria-invalid={invalidRange}
          aria-description={invalidRange ? t('invalidRange') : undefined}
          onChange={event => setFilters({ ...filters, [key]: event.target.value })} />
      </div>)}
      <div className="col-span-full flex flex-wrap items-center justify-end gap-2 xl:col-span-2">
        {!readOnly && invalidRange && <span role="alert" className="text-sm text-destructive">{t('invalidRange')}</span>}
        <Button variant="outline" size="sm" onClick={() => setFilters(initialFilters)}>{t('clear')}</Button>
      </div>
    </div>
    <DataTable label={title} rows={filterOrders(orders, filters)} rowKey={row => row.id}
      error={readOnly && invalidRange ? t('invalidRange') : undefined} columns={[
      { id: 'number', header: t('number'), className: 'ps-4 py-4', cell: row =>
        <button className="font-medium text-primary hover:underline"
          onClick={() => setSelectedId(row.id)}>{row.orderNumber}</button> },
      { id: 'date', header: t('date'), cell: row => formatDate(row.createdAt, locale) },
      { id: 'supplier', header: t('supplier'), className: 'max-w-56 whitespace-normal wrap-anywhere', cell: row => <>
        {row.supplierSnapshot.supplierName}<div className="text-xs text-muted-foreground">{row.supplierSnapshot.supplierCode}</div>
      </> },
      { id: 'store', header: t('store'), cell: () => storeName },
      { id: 'items', header: t(readOnly ? 'totalItems' : 'items'), className: 'text-center', cell: row => formatNumber(row.items.length, locale) },
      { id: 'total', header: t('total'), className: 'text-end font-medium', cell: row => formatMMK(row.grandTotal, locale) },
      { id: 'status', header: t('status'), cell: row =>
        <StatusBadge tone={tones[row.status]}>{t(`states.${row.status}`)}</StatusBadge> },
      readOnly ? { id: 'updated', header: t('updated'), cell: row => formatDateTime(row.updatedAt, locale) }
      : { id: 'actions', header: t('actions'), cell: row => <>
        <Button variant="ghost" size="icon" aria-label={`${t('view')} ${row.orderNumber}`}
          onClick={() => setSelectedId(row.id)}><Eye /></Button>
        {row.status === 'draft' && <Button variant="ghost" size="icon" asChild>
          <Link to={`${row.id}/edit`} aria-label={`${t('edit')} ${row.orderNumber}`}><Pencil /></Link>
        </Button>}
        {actions.map(action => {
          const { target } = action
          if (!canTransition(row, target)) return null
          const label = t(`action.${target}`)
          return <Button key={target} size="sm" variant={target === 'cancelled' ? 'ghost' : 'outline'}
            className={target === 'cancelled' ? 'text-destructive' : undefined}
            aria-label={`${label} ${row.orderNumber}`}
            onClick={() => setConfirmation({ order: row, action })}>{label}</Button>
        })}
      </> },
    ]} />
    {selected && <PurchaseDetails order={selected} storeName={storeName} close={() => setSelectedId(undefined)} />}
    {!readOnly && confirmation && <WorkflowConfirmation {...confirmation} storeName={storeName}
      close={() => setConfirmation(undefined)} />}
  </>
}
