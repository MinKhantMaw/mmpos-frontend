import { useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, Package, Pencil, Plus } from 'lucide-react'
import { useWorkspace } from '@/stores/workspace'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Pagination } from '@/components/ui/pagination'
import { Switch } from '@/components/ui/switch'
import { DataTable } from '@/components/shared/data-table'
import { InventoryHeader, Status } from '../inventory/controls'
import { StockFilters } from '../inventory/stock-filters'
import { filterStock, initialFilters, stockRows, type StockRow } from '../inventory/inventory'
import { useInventory } from '../inventory/store'
import { useCatalog } from '../inventory/use-catalog'
import { ProductEditor } from './product-editor'
import type { CatalogProduct } from './catalog'

function Thumbnail({ product }: { product: CatalogProduct }) {
  return product.image
    ? <img alt="" src={product.image} className="size-10 rounded-md object-cover" />
    : <Package className="size-10 rounded-md bg-accent p-2.5 text-accent-foreground" />
}

function Details({ row, close }: { row: StockRow; close: () => void }) {
  const { t, name, date, money, number, categoryOptions } = useCatalog()
  const { product } = row
  const fields = [
    ['sku', product.sku], ['barcode', product.barcode],
    ['category', categoryOptions.find(option => option.id === product.categoryId)?.label],
    ['unit', t(`pos:${product.unit}`)], ['sellingPrice', money(product.sellingPrice)],
    ['costPrice', money(product.costPrice)], ['available', number(row.quantity)],
    ['minimum', number(product.minimumStockLevel)], ['activity', t(product.isActive ? 'active' : 'inactive')],
    ['created', date(product.createdAt)], ['updated', date(product.updatedAt)],
  ] as const
  return (
    <Dialog open onOpenChange={close}>
      <DialogContent aria-describedby={undefined} className="wrap-anywhere">
        <Thumbnail product={product} />
        <DialogTitle>{name(product)}</DialogTitle>
        {product.description && <p className="type-secondary">{product.description}</p>}
        <dl className="divide-y text-sm">
          {fields.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 py-2">
              <dt className="text-muted-foreground">{t(label)}</dt><dd className="text-end">{value || '—'}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}

const pageSize = 8

export default function ProductsPage() {
  const { products, inventory, toggleProduct } = useInventory()
  const { t, name, categoryOptions, money, number } = useCatalog()
  const store = useWorkspace(state => state.store)
  const [filters, setFilters] = useState(initialFilters)
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<CatalogProduct | 'new' | null>(null)
  const [detail, setDetail] = useState<StockRow>()
  const rows = filterStock(stockRows(products, inventory, store.id), filters)
  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const current = Math.min(page, pages)
  return <>
    <InventoryHeader page="products" description={t('productsIntro', { store: t(`translation:stores.${store.name}`) })}
      actions={<Button onClick={() => { setPage(1); setEditor('new') }}><Plus />{t('addProduct')}</Button>} />
    <StockFilters filters={filters} change={next => { setFilters(next); setPage(1) }} />
    <DataTable label={t('translation:nav.products')} rows={rows.slice((current - 1) * pageSize, current * pageSize)}
      rowKey={row => row.id} columns={[
        { id: 'name', header: t('product'), className: 'ps-4', cell: ({ product }) =>
          <div className="flex items-center gap-3 font-medium"><Thumbnail product={product} />{name(product)}</div> },
        { id: 'sku', header: t('sku'), cell: row => row.product.sku },
        { id: 'barcode', header: t('barcode'), cell: row => row.product.barcode || '—' },
        { id: 'category', header: t('category'), cell: row => categoryOptions.find(option => option.id === row.product.categoryId)?.label },
        { id: 'selling', header: t('selling'), className: 'text-end', cell: row => money(row.product.sellingPrice) },
        { id: 'cost', header: t('cost'), className: 'text-end', cell: row => money(row.product.costPrice) },
        { id: 'stock', header: t('available'), className: 'text-center', cell: row => number(row.quantity) },
        { id: 'status', header: t('dashboard:status'), cell: ({ product }) => <Status value={product.isActive ? 'active' : 'inactive'} /> },
        { id: 'actions', header: t('actions'), className: 'pe-4', cell: row =>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label={`${t('details')} ${name(row.product)}`} onClick={() => setDetail(row)}><Eye /></Button>
            <Button variant="ghost" size="icon" aria-label={`${t('edit')} ${name(row.product)}`} onClick={() => setEditor(row.product)}><Pencil /></Button>
            <Switch aria-label={`${t('active')} ${name(row.product)}`} checked={row.product.isActive}
              onCheckedChange={() => toggleProduct(row.product.id)} />
          </div> },
      ]} />
    <Pagination className="items-center gap-3">
      <Button variant="outline" size="icon" disabled={current === 1} aria-label={t('translation:previous')}
        onClick={() => setPage(current - 1)}><ChevronLeft /></Button>
      <span className="type-secondary">{number(current)} / {number(pages)}</span>
      <Button variant="outline" size="icon" disabled={current >= pages} aria-label={t('translation:next')}
        onClick={() => setPage(current + 1)}><ChevronRight /></Button>
    </Pagination>
    {editor && <ProductEditor product={editor === 'new' ? undefined : editor} close={() => setEditor(null)} />}
    {detail && <Details row={detail} close={() => setDetail(undefined)} />}
  </>
}
