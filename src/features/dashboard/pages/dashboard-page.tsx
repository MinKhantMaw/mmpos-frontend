import { useState } from 'react'
import { CalendarDays, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Trail } from '@/app/router/pages'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useWorkspace } from '@/stores/workspace'
import { ranges, type Range } from '../types'
import { getDashboard } from '../data/dashboard-mock-data'
import { KpiCards, SalesByCategory } from '../components/summary'
import { SalesOverview } from '../components/sales-overview'
import { RecentSales, TopProducts, LowStock } from '../components/dashboard-tables'

export default function Dashboard() {
  const { t, i18n } = useTranslation(['dashboard', 'translation'])
  const locale = i18n.language === 'my' ? 'my' : 'en'
  const store = useWorkspace(state => state.store)
  const [range, setRange] = useState<Range>('week')
  const [now, setNow] = useState(() => new Date())
  const data = getDashboard(range, store.id, now)
  const title = t('translation:nav.dashboard')
  return (
    <>
      <title>{`${title} · ${t('translation:brand')}`}</title>
      <PageHeader title={title} breadcrumbs={<Trail current={title} group="main" />}
        description={t('intro', { store: t(`translation:stores.${store.name}`) })}
        actions={<>
          <Select value={range} onValueChange={value => {
            const selected = ranges.find(item => item === value)
            if (selected) setRange(selected)
          }}>
            <SelectTrigger aria-label={t('range')} className="bg-card">
              <CalendarDays /><SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ranges.map(item => <SelectItem key={item} value={item}>{t(item)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={() => {
            setNow(new Date())
            toast.success(t('refreshed'))
          }}>
            <RefreshCw />{t('refresh')}
          </Button>
        </>}
      />
      <KpiCards metrics={data.metrics} locale={locale} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <SalesOverview key={range} points={data.points} locale={locale} />
        <SalesByCategory categories={data.categories} locale={locale} />
      </div>
      <RecentSales rows={data.recent} locale={locale} />
      <div className="grid gap-5 xl:grid-cols-2">
        <TopProducts rows={data.products} locale={locale} />
        <LowStock rows={data.alerts} locale={locale} />
      </div>
    </>
  )
}
