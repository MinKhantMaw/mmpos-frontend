import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageContainer } from '@/components/shared/page-container'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Toaster } from '@/components/ui/sonner'
import { Sidebar } from './sidebar'
import { Header } from './header'

export function AppLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [drawer, setDrawer] = useState(false)
  const [collapsed, setCollapsed] = useState(() => !matchMedia('(min-width: 64rem)').matches)

  useEffect(() => {
    const desktop = matchMedia('(min-width: 64rem)')
    const tablet = matchMedia('(min-width: 48rem)')
    function resize() {
      setDrawer(false)
      setCollapsed(!desktop.matches)
    }
    desktop.addEventListener('change', resize)
    tablet.addEventListener('change', resize)
    const dismiss = () => setDrawer(false)
    window.addEventListener('popstate', dismiss)
    return () => {
      desktop.removeEventListener('change', resize)
      tablet.removeEventListener('change', resize)
      window.removeEventListener('popstate', dismiss)
    }
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  function toggleTheme() {
    document.documentElement.classList.toggle('dark', !dark)
    localStorage.setItem('orbit.theme', dark ? 'light' : 'dark')
    setDark(!dark)
  }

  return (
    <div className="flex min-h-dvh">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-card focus:p-3">{t('skip')}</a>
      <aside className="sticky top-0 hidden h-dvh shrink-0 md:block">
        <Sidebar collapsed={collapsed} />
      </aside>
      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" aria-describedby={undefined} className="w-72 max-w-[90vw] gap-0 border-0 bg-sidebar text-sidebar-foreground">
          <SheetTitle className="sr-only">{t('navigation')}</SheetTitle>
          <Sidebar onNavigate={() => setDrawer(false)} />
        </SheetContent>
      </Sheet>
      <div className="min-w-0 flex-1">
        <Header
          collapsed={collapsed}
          drawer={drawer}
          onMenu={() => setDrawer(true)}
          onCollapse={() => setCollapsed(!collapsed)}
          dark={dark}
          onTheme={toggleTheme}
        />
        <main id="content" tabIndex={-1}>
          <PageContainer><Outlet /></PageContainer>
        </main>
      </div>
      <Toaster theme={dark ? 'dark' : 'light'} />
    </div>
  )
}
