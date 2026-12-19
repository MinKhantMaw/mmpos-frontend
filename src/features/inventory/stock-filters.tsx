import { SearchField } from '@/components/shared/search-field'
import { Choice } from './controls'
import { useCatalog } from './use-catalog'
import type { initialFilters } from './inventory'

interface FilterProps {
  filters: typeof initialFilters
  change: (filters: typeof initialFilters) => void
  store?: { id: string; select: (id: string) => void }
}

export function StockFilters({ filters, change, store }: FilterProps) {
  const { t, categoryOptions, storeOptions } = useCatalog()
  const options = (keys: string[]) => keys.map(id => ({ id, label: t(id) }))
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
      <SearchField placeholder={t('pos:findProduct')} className="bg-card" value={filters.search}
        onChange={event => change({ ...filters, search: event.target.value })} />
      <Choice label={t('category')} all={t('allCategories')} options={categoryOptions} value={filters.category}
        onChange={category => change({ ...filters, category })} />
      <Choice label={t('stockStatus')} all={t('allStock')} options={options(['inStock', 'low', 'out'])}
        value={filters.status} onChange={status => change({ ...filters, status })} />
      {store
        ? <Choice label={t('store')} value={store.id} options={storeOptions} onChange={store.select} />
        : <Choice label={t('activity')} all={t('allActivity')} options={options(['active', 'inactive'])}
            value={filters.activity} onChange={activity => change({ ...filters, activity })} />}
    </div>
  )
}
