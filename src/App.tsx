import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/app/layouts/app-layout'
import { groups, modules, type ModuleId } from '@/app/router/navigation'
import { Placeholder, Welcome } from '@/app/router/pages'
import { lazy, Suspense, type ComponentType } from 'react'
import { LoadingState } from '@/components/shared/loading-state'

const PurchaseEditor = lazy(() => import('@/features/purchases/purchase-editor'))

const pages: Partial<Record<ModuleId, ComponentType>> = {
  dashboard: lazy(() => import('@/features/dashboard/pages/dashboard-page')),
  pos: lazy(() => import('@/features/pos/pages/pos-page')),
  products: lazy(() => import('@/features/products/products-page')),
  categories: lazy(() => import('@/features/categories/categories-page')),
  suppliers: lazy(() => import('@/features/suppliers/suppliers-page')),
  orders: lazy(() => import('@/features/purchases/purchase-orders-page')),
  purchases: lazy(() => import('@/features/purchases/purchase-orders-page').then(m => ({ default: m.PurchaseHistoryPage }))),
  stock: lazy(() => import('@/features/inventory/stock-page')),
  adjustments: lazy(() => import('@/features/inventory/movements').then(m => ({ default: m.Adjustments }))),
  transfers: lazy(() => import('@/features/inventory/movements').then(m => ({ default: m.Transfers }))),
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Welcome />} />
          {['new', ':id/edit'].map(path => (
            <Route key={path} path={`${modules.orders[0]}/${path}`}
              element={<Suspense fallback={<LoadingState />}><PurchaseEditor /></Suspense>} />
          ))}
          {groups.flatMap(group => group.items.map(id => {
            const Page = pages[id]
            return (
              <Route key={id} path={modules[id][0]} element={Page
                ? <Suspense fallback={<LoadingState />}><Page /></Suspense>
                : <Placeholder id={id} group={group.id} />}
              />
            )
          }))}
          <Route path="*" element={<Placeholder />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
