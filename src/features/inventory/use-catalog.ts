import { useTranslation } from 'react-i18next'
import { stores } from '@/services/mock/stores'
import { formatDateTime, formatMMK, formatNumber } from '@/utils/format'
import type { Category } from '../products/catalog'
import { useInventory } from './store'

export function useCatalog() {
  const { t, i18n } = useTranslation('inventory')
  const locale = i18n.language === 'my' ? 'my' : 'en'
  const { products, categories } = useInventory()
  const name = (item: Pick<Category, 'name' | 'translatedName'>) =>
    locale === 'my' && item.translatedName ? item.translatedName : item.name
  const storeOptions = stores.map(store => ({ id: store.id, label: t(`translation:stores.${store.name}`) }))
  return {
    t, name, storeOptions,
    categoryOptions: categories.map(row => ({ id: row.id, label: name(row) })),
    productOptions: products.map(row => ({ id: row.id, label: `${name(row)} · ${row.sku}` })),
    money: (amount: bigint) => formatMMK(amount, locale),
    number: (amount: number | bigint) => formatNumber(amount, locale),
    date: (value: Date) => formatDateTime(value, locale),
  }
}
