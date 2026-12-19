import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Trail } from '@/app/router/pages'
import { PageHeader } from '@/components/shared/page-header'
import { SearchField } from '@/components/shared/search-field'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SupplierEditor } from './supplier-editor'
import { SupplierDetails } from './supplier-details'
import { filterSuppliers, type Supplier } from './supplier'
import { useSuppliers } from './store'

export default function SuppliersPage() {
  const { t } = useTranslation('suppliers')
  const title = t('translation:nav.suppliers')
  const { suppliers, deleteSupplier } = useSuppliers()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [editor, setEditor] = useState<Supplier | 'new' | null>(null)
  const [details, setDetails] = useState<Supplier>()
  const [removing, setRemoving] = useState<Supplier>()

  return <>
    <title>{`${title} · ${t('translation:brand')}`}</title>
    <PageHeader title={title} description={t('intro')} breadcrumbs={<Trail current={title} group="purchasing" />}
      actions={<Button onClick={() => setEditor('new')}><Plus />{t('add')}</Button>} />
    <div className="flex flex-col gap-3 sm:flex-row">
      <SearchField className="max-w-md bg-card" placeholder={t('search')} value={query}
        onChange={event => setQuery(event.target.value)} />
      <Select value={status} onValueChange={setStatus}>
        <SelectTrigger aria-label={t('status')} className="w-full bg-card sm:w-52"><SelectValue /></SelectTrigger>
        <SelectContent>
          {['all', 'active', 'inactive'].map(value => <SelectItem key={value} value={value}>{t(value)}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
    <DataTable label={title} rows={filterSuppliers(suppliers, query, status)} rowKey={row => row.id} columns={[
      { id: 'name', header: t('supplierName'), className: 'ps-4 py-3', cell: row => <>
        <button className="block max-w-xs text-start font-medium whitespace-normal wrap-anywhere hover:text-primary hover:underline"
          onClick={() => setDetails(row)}>{row.supplierName}</button>
        <span className="text-xs text-muted-foreground">{row.supplierCode}</span>
      </> },
      { id: 'contact', header: t('contactPerson'), className: 'max-w-56 whitespace-normal wrap-anywhere',
        cell: row => row.contactPerson || '—' },
      { id: 'phone', header: t('phone'), cell: row => <>
        {row.phone || '—'}<div className="max-w-64 text-xs whitespace-normal text-muted-foreground wrap-anywhere">{row.email}</div>
      </> },
      { id: 'city', header: t('city'), className: 'max-w-48 whitespace-normal wrap-anywhere', cell: row => row.city || '—' },
      { id: 'status', header: t('status'), cell: row =>
        <StatusBadge tone={row.status === 'active' ? 'success' : 'neutral'}>{t(row.status)}</StatusBadge> },
      { id: 'actions', header: t('actions'), cell: row => <>
        <Button variant="ghost" size="icon" aria-label={`${t('view')} ${row.supplierName}`}
          onClick={() => setDetails(row)}><Eye /></Button>
        <Button variant="ghost" size="icon" aria-label={`${t('edit')} ${row.supplierName}`}
          onClick={() => setEditor(row)}><Pencil /></Button>
        <Button variant="ghost" size="icon" className="text-destructive" aria-label={`${t('delete')} ${row.supplierName}`}
          onClick={() => setRemoving(row)}><Trash2 /></Button>
      </> },
    ]} />
    {editor && <SupplierEditor supplier={editor === 'new' ? undefined : editor} close={() => setEditor(null)} />}
    {details && <SupplierDetails supplier={details} close={() => setDetails(undefined)} />}
    {removing && <ConfirmDialog open destructive title={t('deleteTitle')}
      description={t('deleteMessage', { name: removing.supplierName, code: removing.supplierCode })}
      confirmLabel={t('delete')} onOpenChange={() => setRemoving(undefined)} onConfirm={() => {
        const error = deleteSupplier(removing.id)
        if (error) toast.error(t(error))
        else toast.success(t('deleted'))
        setRemoving(undefined)
      }} />}
  </>
}
