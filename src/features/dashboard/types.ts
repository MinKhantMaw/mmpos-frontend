export const ranges = ['today', 'week', 'month30', 'month'] as const
export type Range = (typeof ranges)[number]
export type Locale = 'en' | 'my'
export type Metric = 'sales' | 'orders' | 'average' | 'profit'

export interface Sale {
  order: string
  date: Date
  customer: string
  items: number
  total: number
  payment: 'cash' | 'kbz' | 'wave'
  status: 'paid' | 'pending' | 'refunded'
}

interface Product {
  name: string
  sku: string
}

export interface DashboardData {
  metrics: Record<Metric, { value: number; change: number }>
  points: { date: Date; amount: number }[]
  categories: { name: string; amount: number; percent: number }[]
  recent: Sale[]
  products: (Product & { units: number; revenue: number })[]
  alerts: (Product & { current: number; minimum: number; status: 'low' | 'out' })[]
}
