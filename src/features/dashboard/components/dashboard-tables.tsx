import type { ReactNode } from 'react'
import { ArrowRight, Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { modules } from '@/app/router/navigation'
import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { formatDateTime, formatMMK, formatNumber } from '@/utils/format'
import type { DashboardData, Locale } from '../types'

interface SectionProps {
  title: string
  destination: 'sales' | 'products' | 'stock'
  children: ReactNode
}

function Section({ title, destination, children }: SectionProps) {
  const { t } = useTranslation('dashboard')
  return (
    <section className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="type-card-title">{title}</h2>
        <Link to={'/' + modules[destination][0]} aria-label={`${t('all')}: ${title}`}
          className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          {t('all')}<ArrowRight className="size-4" />
        </Link>
      </div>
      {children}
    </section>
  )
}

type Rows<Key extends 'recent' | 'products' | 'alerts'> = { rows: DashboardData[Key]; locale: Locale }

export function RecentSales({ rows, locale }: Rows<'recent'>) {
  const { t } = useTranslation('dashboard')
  const tones = { paid: 'success', pending: 'warning', refunded: 'neutral' } as const
  return (
    <Section title={t('recent')} destination="sales">
      <DataTable rows={rows} label={t('recent')} rowKey={row => row.order} columns={[
        { id: 'order', header: t('order'), className: 'ps-4 py-3 font-medium', cell: row => row.order },
        { id: 'date', header: t('date'), cell: row => formatDateTime(row.date, locale) },
        { id: 'customer', header: t('customer'), cell: row => t(row.customer) },
        { id: 'items', header: t('items'), className: 'text-center', cell: row => formatNumber(row.items, locale) },
        { id: 'total', header: t('total'), className: 'text-end pe-5', cell: row => formatMMK(row.total, locale) },
        { id: 'payment', header: t('payment'), cell: row => t(row.payment) },
        { id: 'status', header: t('status'), className: 'pe-4', cell: row =>
          <StatusBadge tone={tones[row.status]}>{t(row.status)}</StatusBadge> },
      ]} />
    </Section>
  )
}

function Product({ name, sku }: { name: string; sku: string }) {
  const { t } = useTranslation('dashboard')
  return (
    <div className="flex items-center gap-3">
      <Package aria-hidden className="size-9 rounded-md bg-accent p-2 text-accent-foreground" />
      <div className="font-medium">{t(name)}<div className="type-helper font-normal">{sku}</div></div>
    </div>
  )
}

export function TopProducts({ rows, locale }: Rows<'products'>) {
  const { t } = useTranslation('dashboard')
  return (
    <Section title={t('top')} destination="products">
      <DataTable rows={rows} label={t('top')} rowKey={row => row.sku} columns={[
        { id: 'name', header: t('product'), className: 'ps-4 py-3', cell: row => <Product {...row} /> },
        { id: 'units', header: t('units'), className: 'text-end', cell: row => formatNumber(row.units, locale) },
        { id: 'revenue', header: t('revenue'), className: 'text-end pe-4', cell: row => formatMMK(row.revenue, locale) },
      ]} />
    </Section>
  )
}

export function LowStock({ rows, locale }: Rows<'alerts'>) {
  const { t } = useTranslation('dashboard')
  return (
    <Section title={t('alerts')} destination="stock">
      <DataTable rows={rows} label={t('alerts')} rowKey={row => row.sku} columns={[
        { id: 'name', header: t('product'), className: 'ps-4 py-3', cell: row => <Product {...row} /> },
        { id: 'current', header: t('current'), className: 'text-center', cell: row => formatNumber(row.current, locale) },
        { id: 'minimum', header: t('minimum'), className: 'text-center', cell: row => formatNumber(row.minimum, locale) },
        { id: 'status', header: t('status'), className: 'pe-4', cell: row =>
          <StatusBadge tone={row.status === 'out' ? 'error' : 'warning'}>{t(row.status)}</StatusBadge> },
      ]} />
    </Section>
  )
}
