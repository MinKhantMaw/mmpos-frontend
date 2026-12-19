import { ChartNoAxesCombined, ReceiptText, ShoppingBag, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { StatCard } from '@/components/shared/stat-card'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatMMK, formatNumber } from '@/utils/format'
import type { DashboardData, Locale } from '../types'

const metricsList = [
  ['sales', Wallet], ['orders', ShoppingBag], ['average', ReceiptText], ['profit', ChartNoAxesCombined],
] as const

export function KpiCards({ metrics, locale }: { metrics: DashboardData['metrics']; locale: Locale }) {
  const { t } = useTranslation('dashboard')
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metricsList.map(([id, Icon]) => {
        const { value, change } = metrics[id]
        const Trend = change < 0 ? TrendingDown : TrendingUp
        return (
          <StatCard key={id} label={t(id)}
            icon={<Icon className="size-8 rounded-md bg-accent p-1.5 text-accent-foreground" />}
            value={<span className="text-xl">{id === 'orders' ? formatNumber(value, locale) : formatMMK(value, locale)}</span>}
            detail={
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={change < 0 ? 'text-destructive' : 'text-success'}>
                  <Trend aria-hidden className="me-1 inline size-4" />
                  {change > 0 && '+'}{formatNumber(change, locale)}%
                </span>
                {t('previous')}
              </div>
            }
          />
        )
      })}
    </div>
  )
}

export function SalesByCategory({ categories, locale }: { categories: DashboardData['categories']; locale: Locale }) {
  const { t } = useTranslation('dashboard')
  return (
    <Card className="min-w-0 gap-5 px-5">
      <h2 className="type-card-title">{t('categories')}</h2>
      <ul className="flex flex-1 flex-col justify-between gap-4">
        {categories.map(({ name, percent, amount }) => (
          <li key={name} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
              <span className="font-medium">{t(name)}</span>
              <span className="tabular-nums">{formatMMK(amount, locale)}
                <span className="ms-2 text-muted-foreground">{formatNumber(percent, locale)}%</span>
              </span>
            </div>
            <Progress aria-label={t(name)} value={percent} className="h-1.5 bg-muted" />
          </li>
        ))}
      </ul>
    </Card>
  )
}
