import { useEffect, useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import { useWorkspace } from '@/stores/workspace'
import { PageHeader } from '@/components/shared/page-header'
import { ErrorState } from '@/components/shared/error-state'
import { LoadingState } from '@/components/shared/loading-state'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { totals } from '../cart'
import { mockServices } from '../services/mock-services'
import { usePos, usePosText } from '../use-pos'
import { ProductGrid } from '../components/product-grid'
import { CartPanel } from '../components/cart-panel'
import { ReceiptDialog } from '../components/receipt-dialog'

export default function PosPage() {
  const store = useWorkspace(state => state.store)
  return <Terminal key={store.id} id={store.id} storeName={store.name} />
}

type Catalog = Awaited<ReturnType<typeof mockServices.products.list>>

function Terminal({ id, storeName }: { id: string; storeName: string }) {
  const { t, money, number } = usePosText()
  const { cart, receipt, dismissReceipt } = usePos()
  const [catalog, setCatalog] = useState<Catalog>()
  const [failed, setFailed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [desktop, setDesktop] = useState(() => matchMedia('(min-width: 64rem)').matches)

  useEffect(() => {
    if (failed) return
    let active = true
    mockServices.products.list(id).then(result => {
      if (active) setCatalog(result)
    }, error => {
      console.error(error)
      if (active) setFailed(true)
    })
    return () => { active = false }
  }, [id, failed])

  useEffect(() => {
    const media = matchMedia('(min-width: 64rem)')
    function resize() {
      setDesktop(media.matches)
      setDrawer(false)
    }
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])

  if (failed) return <ErrorState onRetry={() => setFailed(false)} />
  if (!catalog) return <LoadingState />
  const title = t('translation:nav.pos')
  const panel = <CartPanel customers={catalog.customers} />
  return (
    <>
      <title>{`${title} · ${t('translation:brand')}`}</title>
      <PageHeader title={title} description={t('demo')} />
      <div className="grid items-start gap-5 pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(21rem,34%)] lg:pb-0">
        <ProductGrid products={catalog.products} />
        {desktop ? (
          <aside className="sticky top-21">{panel}</aside>
        ) : (
          <Sheet open={drawer && !receipt} onOpenChange={setDrawer}>
            <div className="sticky bottom-0 z-20 -mx-4 -mb-20 border-t bg-card p-3 sm:-mx-6">
              <Button className="h-auto min-h-12 w-full justify-between whitespace-normal" onClick={() => setDrawer(true)}>
                <ShoppingCart />{t('viewCart', { countLabel: number(cart.lines.length) })}
                <span className="ms-auto">{money(totals(cart).total)}</span>
              </Button>
            </div>
            <SheetContent aria-describedby={undefined} className="w-full gap-0 p-0 sm:max-w-md">
              <SheetTitle className="sr-only">{t('cart')}</SheetTitle>
              {panel}
            </SheetContent>
          </Sheet>
        )}
      </div>
      {receipt && <ReceiptDialog receipt={receipt} storeName={t(`translation:stores.${storeName}`)}
        onClose={() => { setDrawer(false); dismissReceipt() }} />}
    </>
  )
}
