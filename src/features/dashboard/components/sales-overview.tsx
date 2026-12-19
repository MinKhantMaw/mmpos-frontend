import { useState } from 'react'
import { isSameDay } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/shared/empty-state'
import { formatDate, formatDateTime, formatMMK, formatNumber } from '@/utils/format'
import type { DashboardData, Locale } from '../types'

export function SalesOverview({ points, locale }: { points: DashboardData['points']; locale: Locale }) {
  const { t } = useTranslation('dashboard')
  const [active, setActive] = useState<number | null>(null)
  if (!points.length) return <Card><EmptyState /></Card>
  const last = points.length - 1
  const tickCount = Math.min(last, 4)
  const hourly = isSameDay(points[0].date, points[last].date)
  const ticks = new Intl.DateTimeFormat(locale, {
    numberingSystem: locale === 'my' ? 'mymr' : 'latn',
    ...(hourly ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : { day: 'numeric', month: 'numeric' }),
  })
  const step = Math.max(1, Math.ceil(Math.max(...points.map(point => point.amount)) / 400000)) * 100000
  const x = (index: number) => last ? index / last * 100 : 50
  const y = (amount: number) => 100 - amount / (4 * step) * 100
  const line = points.map((point, index) => `${x(index)},${y(point.amount)}`).join(' ')
  const selected = active === null ? null : points[active]
  return (
    <Card className="min-w-0 gap-0 px-5">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="type-card-title">{t('overview')}</h2>
        <span className="type-helper">{t('currency')}</span>
      </div>
      <p className="type-helper mt-1">{formatDate(points[0].date, locale)}
        {!hourly && ` – ${formatDate(points[last].date, locale)}`}
      </p>
      <div className="mt-7 mb-8 flex min-h-48 flex-1 gap-3 pe-4 text-xs text-muted-foreground">
        <div className="relative text-end tabular-nums">
          {[4, 3, 2, 1, 0].map(n => (
            <div key={n} className="relative h-0 whitespace-nowrap" style={{ top: `${(4 - n) * 25}%` }}>
              <span className="inline-block -translate-y-1/2">{formatNumber(step * n, locale)}</span>
            </div>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" onPointerLeave={() => setActive(null)}>
          <svg aria-hidden className="absolute size-full overflow-visible text-primary" viewBox="0 0 100 100" preserveAspectRatio="none">
            {[0, 25, 50, 75, 100].map(value => (
              <line key={value} x2="100" y1={value} y2={value} stroke="var(--border)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            ))}
            <polygon points={`0,100 ${line} 100,100`} fill="currentColor" opacity=".09" />
            <polyline points={line} stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke" />
          </svg>
          {points.map(({ amount, date }, index) => {
            const label = hourly ? formatDateTime(date, locale) : formatDate(date, locale)
            const start = Math.max(0, x(index - 0.5))
            const end = Math.min(100, x(index + 0.5))
            return (
              <button key={date.getTime()} type="button" aria-label={`${label}: ${formatMMK(amount, locale)}`}
                className="absolute inset-y-0 rounded-sm focus-visible:outline-ring"
                style={{ left: `${start}%`, right: `${100 - end}%` }}
                onPointerEnter={() => setActive(index)} onFocus={() => setActive(index)}
                onClick={() => setActive(index)} onBlur={() => setActive(null)}
                onKeyDown={event => { if (event.key === 'Escape') setActive(null) }}>
                {(last < 10 || active === index) && (
                  <span className="absolute size-2 -translate-1/2 rounded-full border-2 border-primary bg-card"
                    style={{ top: `${y(amount)}%`, left: index === 0 ? '0%' : index === last ? '100%' : '50%' }} />
                )}
              </button>
            )
          })}
          {Array.from({ length: tickCount + 1 }, (_, n) => {
            const index = Math.round(n * last / Math.max(1, tickCount))
            return (
              <span key={n} className={`absolute top-full mt-3 -translate-x-1/2 whitespace-nowrap ${n % 2 && n !== tickCount ? 'hidden sm:block' : ''}`}
                style={{ left: `${x(index)}%` }}>
                {ticks.format(points[index].date)}
              </span>
            )
          })}
          {selected && active !== null && (
            <div role="tooltip" className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-md border bg-popover px-3 py-2 text-popover-foreground shadow-md"
              style={{ left: `clamp(5rem, ${x(active)}%, 100% - 5rem)` }}>
              <div>{hourly ? formatDateTime(selected.date, locale) : formatDate(selected.date, locale)}</div>
              <strong className="whitespace-nowrap">{formatMMK(selected.amount, locale)}</strong>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
