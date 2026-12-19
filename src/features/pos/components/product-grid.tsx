import { useState } from 'react'
import {
  Barcode, Coffee, Cookie, Croissant, CupSoda, Droplets, GlassWater, Milk,
  Package, Plus, Popcorn, SoapDispenserDroplet, Soup, Wheat, type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { SearchField } from '@/components/shared/search-field'
import { EmptyState } from '@/components/shared/empty-state'
import { cn } from '@/lib/utils'
import { matchProduct, normalizeDigits } from '../cart'
import { usePos, usePosText } from '../use-pos'
import type { Product } from '../types'

const icons: Record<string, LucideIcon> = {
  water: GlassWater, coffee: Coffee, noodles: Soup, chips: Popcorn, rice: Wheat, oil: Droplets,
  soap: SoapDispenserDroplet, milk: Milk, cookies: Cookie, bread: Croissant, tea: CupSoda,
}
const colors = {
  drinks: 'bg-accent text-accent-foreground', snacks: 'bg-warning/10 text-warning',
  food: 'bg-success/10 text-success', household: 'bg-secondary text-secondary-foreground',
}

export function ProductGrid({ products }: { products: Product[] }) {
  const { t, name, money, number } = usePosText()
  const { cart, pending, setQuantity } = usePos()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const categories = ['', ...new Set(products.map(product => product.category))]
  const visible = products.filter(product => matchProduct(product, name(product.name), query, category))

  function quantity(product: Product) {
    return cart.lines.find(line => line.product.id === product.id)?.quantity ?? 0
  }

  function add(product: Product) {
    if (!setQuantity(product, quantity(product) + 1)) {
      toast.error(t('limit'))
      return false
    }
    if (cart.discount) toast.info(t('invalidated'))
    return true
  }

  return (
    <section className="min-w-0 space-y-4">
      <div className="relative">
        <SearchField className="h-11 bg-card pe-11" placeholder={t('findProduct')} value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            const scanned = visible.find(product => product.barcode === normalizeDigits(query.trim()))
            if (scanned && add(scanned)) setQuery('')
          }} />
        <Barcode aria-hidden className="pointer-events-none absolute end-3 top-3 size-5 text-muted-foreground" />
      </div>
      <div className="flex flex-wrap gap-2">
        {categories.map(key => (
          <Button key={key} variant={key === category ? 'default' : 'outline'} aria-pressed={key === category}
            className="h-auto min-h-9 rounded-full px-4 py-1" onClick={() => setCategory(key)}>
            {key ? name(key) : t('all')}
          </Button>
        ))}
      </div>
      {!visible.length && <EmptyState />}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {visible.map(product => {
          const Icon = icons[product.name] ?? Package
          const count = quantity(product)
          const label = name(product.name)
          return (
            <button key={product.id} type="button" aria-label={t('add', { product: label })}
              aria-describedby={`details-${product.id}`}
              disabled={pending || count >= product.stock} onClick={() => add(product)}
              className={cn(
                'group flex min-w-0 scroll-mb-24 flex-col rounded-lg border bg-card p-2.5 text-start shadow-xs transition-colors enabled:hover:border-primary focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed lg:scroll-mb-1',
                count > 0 && 'border-primary/60', !product.stock && 'opacity-65',
              )}>
              <span className={cn('relative grid h-20 w-full place-items-center rounded-md', colors[product.category])}>
                <Icon className="size-9" strokeWidth={1.5} />
                {count > 0 && <span className="absolute end-2 top-2 rounded-full bg-primary px-2 text-xs text-primary-foreground">{number(count)}</span>}
              </span>
              <span className="mt-3 text-sm font-semibold wrap-anywhere">{label}</span>
              <span className="type-helper mb-3">{product.sku}</span>
              <span id={`details-${product.id}`} className="mt-auto w-full">
                <span className="text-sm font-semibold text-primary">{money(product.price)}</span>
                <span className="mt-1 flex w-full items-center justify-between gap-1">
                  <span className={cn('type-helper', !product.stock && 'text-destructive')}>
                    {!product.stock ? t('dashboard:out') : count === product.stock ? t('limit')
                      : t('stock', { amount: number(product.stock), unit: t(product.unit) })}
                  </span>
                  {count < product.stock && <Plus className="size-6 shrink-0 rounded-md bg-accent p-1 text-accent-foreground group-hover:bg-primary group-hover:text-primary-foreground" />}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
