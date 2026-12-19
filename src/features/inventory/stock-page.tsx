import { useState } from 'react'
import { Boxes, CircleAlert, Package, PackageX, Wallet } from 'lucide-react'
import { useWorkspace } from '@/stores/workspace'
import { stores } from '@/services/mock/stores'
import { DataTable } from '@/components/shared/data-table'
import { StatCard } from '@/components/shared/stat-card'
import { InventoryHeader, Status } from './controls'
import { filterStock, initialFilters, stockRows, stockSummary } from './inventory'
import { StockFilters } from './stock-filters'
import { useInventory } from './store'
import { useCatalog } from './use-catalog'

export default function StockPage() {
  const { t, name, number, money, date, categoryOptions, storeOptions } = useCatalog()
  const { products, inventory } = useInventory()
  const { store, selectStore } = useWorkspace()
  const [filters, change] = useState(initialFilters)
  const rows = stockRows(products, inventory, store.id)
  const summary = stockSummary(rows)
  const storeName = storeOptions.find(option => option.id === store.id)?.label
  return <>
    <InventoryHeader page="stock" description={t('stockIntro', { store: storeName })} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
      {([['products', Package], ['quantity', Boxes], ['low', CircleAlert], ['out', PackageX]] as const).map(([key, Icon]) => (
        <StatCard key={key} label={t(key)} icon={<Icon className="size-4" />} value={number(summary[key])} />
      ))}
      <div className="sm:col-span-2 [&>div]:h-full">
        <StatCard label={t('valuation')} icon={<Wallet className="size-4" />} value={money(summary.valuation)} />
      </div>
    </div>
    <StockFilters filters={filters} change={change} store={{ id: store.id, select: id => {
      const selected = stores.find(item => item.id === id)
      if (selected) selectStore(selected)
    } }} />
    <DataTable label={t('translation:nav.stock')} rows={filterStock(rows, filters)} rowKey={row => row.id} columns={[
      { id: 'product', header: t('product'), className: 'ps-4 py-4 font-medium', cell: row => name(row.product) },
      { id: 'sku', header: t('sku'), cell: row => row.product.sku },
      { id: 'category', header: t('category'), cell: row => categoryOptions.find(item => item.id === row.product.categoryId)?.label },
      { id: 'store', header: t('store'), cell: () => storeName },
      { id: 'quantity', header: t('available'), className: 'text-center', cell: row => number(row.quantity) },
      { id: 'minimum', header: t('minimum'), className: 'text-center', cell: row => number(row.product.minimumStockLevel) },
      { id: 'status', header: t('stockStatus'), cell: row => <Status value={row.status} /> },
      { id: 'updatedAt', header: t('updated'), className: 'pe-4', cell: row => date(row.updatedAt) },
    ]} />
  </>
}
