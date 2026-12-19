import { subDays, subMinutes } from 'date-fns'
import type { DashboardData, Range, Sale } from '../types'

// Pre-filled demo snapshots, not aggregates of the example receipts.
interface Snapshot {
  metrics: DashboardData['metrics']
  series: number[]
  categories: DashboardData['categories']
  products: DashboardData['products']
}

const snapshots: Record<Range, Snapshot> = {
  today: {
    metrics: {
      sales: { value: 1440000, change: 8.4 }, orders: { value: 80, change: 6.7 },
      average: { value: 18000, change: 1.6 }, profit: { value: 345600, change: -2.1 },
    },
    series: [60000, 120000, 90000, 240000, 185000, 110000, 175000, 260000, 200000],
    categories: [
      { name: 'food', amount: 504000, percent: 35 },
      { name: 'drinks', amount: 432000, percent: 30 },
      { name: 'snacks', amount: 259200, percent: 18 },
      { name: 'household', amount: 158400, percent: 11 },
      { name: 'other', amount: 86400, percent: 6 },
    ],
    products: [
      { name: 'water', sku: 'BEV-104', units: 62, revenue: 49600 },
      { name: 'coffee', sku: 'BEV-207', units: 44, revenue: 110000 },
      { name: 'noodles', sku: 'FD-302', units: 38, revenue: 45600 },
      { name: 'chips', sku: 'SN-012', units: 25, revenue: 50000 },
    ],
  },
  week: {
    metrics: {
      sales: { value: 11200000, change: 12.8 }, orders: { value: 640, change: 15.5 },
      average: { value: 17500, change: -2.3 }, profit: { value: 2688000, change: 9.6 },
    },
    series: [1080000, 1640000, 1260000, 1920000, 1520000, 2340000, 1440000],
    categories: [
      { name: 'food', amount: 4256000, percent: 38 },
      { name: 'drinks', amount: 3024000, percent: 27 },
      { name: 'snacks', amount: 1904000, percent: 17 },
      { name: 'household', amount: 1344000, percent: 12 },
      { name: 'other', amount: 672000, percent: 6 },
    ],
    products: [
      { name: 'water', sku: 'BEV-104', units: 420, revenue: 336000 },
      { name: 'noodles', sku: 'FD-302', units: 315, revenue: 378000 },
      { name: 'coffee', sku: 'BEV-207', units: 286, revenue: 715000 },
      { name: 'chips', sku: 'SN-012', units: 201, revenue: 402000 },
    ],
  },
  month30: {
    metrics: {
      sales: { value: 48000000, change: 6.2 }, orders: { value: 2500, change: -1.8 },
      average: { value: 19200, change: 8.1 }, profit: { value: 11040000, change: 4.3 },
    },
    series: [
      1240000, 1870000, 1560000, 1420000, 1110000, 2100000, 1920000, 1370000,
      1450000, 1990000, 1210000, 1750000, 1510000, 2180000, 1850000, 1420000,
      1160000, 1580000, 1750000, 1320000, 1950000, 1420000, 1640000,
      1080000, 1640000, 1260000, 1920000, 1520000, 2340000, 1440000,
    ],
    categories: [
      { name: 'food', amount: 19200000, percent: 40 },
      { name: 'drinks', amount: 11520000, percent: 24 },
      { name: 'snacks', amount: 7680000, percent: 16 },
      { name: 'household', amount: 6240000, percent: 13 },
      { name: 'other', amount: 3360000, percent: 7 },
    ],
    products: [
      { name: 'water', sku: 'BEV-104', units: 1850, revenue: 1480000 },
      { name: 'coffee', sku: 'BEV-207', units: 1340, revenue: 3350000 },
      { name: 'noodles', sku: 'FD-302', units: 1230, revenue: 1476000 },
      { name: 'chips', sku: 'SN-012', units: 860, revenue: 1720000 },
    ],
  },
  month: {
    metrics: {
      sales: { value: 28800000, change: 7.9 }, orders: { value: 1600, change: 9.3 },
      average: { value: 18000, change: -1.3 }, profit: { value: 7200000, change: 11.2 },
    },
    series: [
      1510000, 2180000, 1850000, 1420000, 1160000, 1580000, 1750000, 1320000, 1950000,
      1420000, 1640000, 1080000, 1640000, 1260000, 1920000, 1520000, 2340000, 1440000,
    ],
    categories: [
      { name: 'food', amount: 10368000, percent: 36 },
      { name: 'drinks', amount: 8064000, percent: 28 },
      { name: 'snacks', amount: 5184000, percent: 18 },
      { name: 'household', amount: 3744000, percent: 13 },
      { name: 'other', amount: 1440000, percent: 5 },
    ],
    products: [
      { name: 'water', sku: 'BEV-104', units: 1160, revenue: 928000 },
      { name: 'noodles', sku: 'FD-302', units: 830, revenue: 996000 },
      { name: 'coffee', sku: 'BEV-207', units: 765, revenue: 1912500 },
      { name: 'chips', sku: 'SN-012', units: 520, revenue: 1040000 },
    ],
  },
}

const alerts: DashboardData['alerts'] = [
  { name: 'milk', sku: 'DA-023', current: 0, minimum: 12, status: 'out' },
  { name: 'rice', sku: 'FD-108', current: 3, minimum: 10, status: 'low' },
  { name: 'oil', sku: 'FD-114', current: 5, minimum: 15, status: 'low' },
  { name: 'soap', sku: 'HH-085', current: 8, minimum: 20, status: 'low' },
]

export function getDashboard(range: Range, storeId: string, now: Date): DashboardData {
  const { series, metrics, categories, products } = snapshots[range]
  const hourly = range === 'today' || (range === 'month' && now.getDate() === 1)
  const values = hourly ? snapshots.today.series : range === 'month'
    ? [...series, ...series].slice(-now.getDate())
    : series
  const start = new Date(now).setHours(0, 0, 0, 0)
  const points = values.map((amount, index) => ({
    amount,
    date: hourly
      ? new Date(start + (now.getTime() - start) * index / (values.length - 1))
      : subDays(now, values.length - index - 1),
  }))
  const time = (minutes: number) => new Date(Math.max(start, subMinutes(now, minutes).getTime()))
  const recent: Sale[] = [
    { order: '1084', date: time(2), customer: 'walkIn', items: 4, total: 22500, payment: 'kbz', status: 'paid' },
    { order: '1083', date: time(9), customer: 'su', items: 2, total: 8600, payment: 'cash', status: 'paid' },
    { order: '1082', date: time(16), customer: 'min', items: 6, total: 47200, payment: 'wave', status: 'pending' },
    { order: '1081', date: time(24), customer: 'walkIn', items: 3, total: 14500, payment: 'cash', status: 'paid' },
    { order: '1080', date: time(35), customer: 'may', items: 1, total: 6500, payment: 'kbz', status: 'refunded' },
  ]
  return {
    metrics, categories, products, points, alerts,
    recent: recent.map(sale => ({ ...sale, order: `${storeId.toUpperCase()}-${sale.order}` })),
  }
}
