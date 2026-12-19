import {
  ArrowLeftRight, ArrowRightLeft, Boxes, ChartNoAxesCombined, ClipboardCheck,
  ClipboardList, FolderTree, HandCoins, History, LayoutDashboard, Monitor,
  Package, ReceiptText, RotateCcw, Settings, ShieldCheck, SlidersHorizontal,
  Truck, UserRoundCog, Users, Wallet, WalletCards, type LucideIcon,
} from 'lucide-react'

export const modules = {
  dashboard: ['dashboard', LayoutDashboard],
  pos: ['pos', Monitor],
  sales: ['sales', ReceiptText],
  products: ['products', Package],
  categories: ['categories', FolderTree],
  stock: ['inventory', Boxes],
  transfers: ['inventory/transfers', ArrowRightLeft],
  adjustments: ['inventory/adjustments', SlidersHorizontal],
  suppliers: ['suppliers', Truck],
  orders: ['purchases/orders', ClipboardList],
  receiving: ['purchases/receiving', ClipboardCheck],
  purchases: ['purchases/history', History],
  customers: ['customers', Users],
  returns: ['returns', RotateCcw],
  exchanges: ['exchanges', ArrowLeftRight],
  refunds: ['refunds', HandCoins],
  expenses: ['expenses', WalletCards],
  cash: ['cash-management', Wallet],
  reports: ['reports', ChartNoAxesCombined],
  users: ['users', UserRoundCog],
  roles: ['roles', ShieldCheck],
  settings: ['settings', Settings],
} satisfies Record<string, [string, LucideIcon]>

export type ModuleId = keyof typeof modules
export const groups: { id: string; items: ModuleId[] }[] = [
  { id: 'main', items: ['dashboard', 'pos', 'sales'] },
  { id: 'catalog', items: ['products', 'categories'] },
  { id: 'inventory', items: ['stock', 'transfers', 'adjustments'] },
  { id: 'purchasing', items: ['suppliers', 'orders', 'receiving', 'purchases'] },
  { id: 'customers', items: ['customers'] },
  { id: 'transactions', items: ['returns', 'exchanges', 'refunds'] },
  { id: 'finance', items: ['expenses', 'cash'] },
  { id: 'analytics', items: ['reports'] },
  { id: 'administration', items: ['users', 'roles', 'settings'] },
]
