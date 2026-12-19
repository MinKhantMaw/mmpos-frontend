import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, Orbit } from 'lucide-react'
import { Link, matchPath, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { groups, modules } from '@/app/router/navigation'
import { SidebarLink, SidebarNav } from '@/components/ui/sidebar-nav'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface SidebarProps {
  collapsed?: boolean
  onNavigate?: () => void
}

function NavGroup({ collapsed, label, children }: { collapsed: boolean; label: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <div className={cn('space-y-1', collapsed && 'not-first:border-t not-first:border-sidebar-border not-first:pt-4')}>
      {!collapsed && (
        <button
          type="button" aria-expanded={open}
          className="flex w-full items-center justify-between px-3 py-1 text-[11px] font-semibold tracking-widest text-sidebar-foreground/65 uppercase hover:text-sidebar-foreground"
          onClick={() => setOpen(!open)}
        >
          {label}
          <ChevronDown className={cn('size-3.5 transition-transform', !open && '-rotate-90')} />
        </button>
      )}
      {(collapsed || open) && children}
    </div>
  )
}

export function Sidebar({ collapsed = false, onNavigate }: SidebarProps) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      container.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
    })
    return () => cancelAnimationFrame(frame)
  }, [pathname, collapsed])

  return (
    <div ref={container} className={cn(
      'flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground',
      onNavigate ? 'w-full' : collapsed ? 'w-[4.5rem]' : 'w-64',
    )}>
      <Link
        to="/" onClick={onNavigate} aria-label={t('brand')}
        className={cn('flex h-17 shrink-0 items-center gap-3 border-b border-sidebar-border', collapsed ? 'justify-center' : 'px-6')}
      >
        <span className="grid size-9 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
          <Orbit className="size-6" />
        </span>
        {!collapsed && <span className="text-xl font-bold tracking-tight">{t('brand')}</span>}
      </Link>
      <SidebarNav aria-label={t('navigation')} className="min-h-0 flex-1 gap-5 overflow-y-auto overscroll-contain px-3 py-5 [scrollbar-width:thin] [scrollbar-color:var(--sidebar-border)_transparent]">
        {groups.map(group => {
          const active = group.items.some(id => matchPath({ path: '/' + modules[id][0], end: id !== 'orders' }, pathname))
          return (
            <NavGroup key={active ? pathname : group.id} collapsed={collapsed} label={t(`groups.${group.id}`)}>
              {group.items.map(id => {
                const [path, Icon] = modules[id]
                const label = t(`nav.${id}`)
                const link = (
                  <SidebarLink key={id} end={id !== 'orders'} to={'/' + path} aria-label={label} onClick={onNavigate}
                    className={cn('py-2', collapsed && 'justify-center px-0')}>
                    <Icon aria-hidden className="size-[18px] shrink-0" />
                    {!collapsed && label}
                  </SidebarLink>
                )
                return collapsed ? (
                  <Tooltip key={id}>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side="right">{label}</TooltipContent>
                  </Tooltip>
                ) : link
              })}
            </NavGroup>
          )
        })}
      </SidebarNav>
    </div>
  )
}
