import type { ComponentProps } from 'react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'

export function SidebarNav({ className, ...props }: ComponentProps<'nav'>) {
  return (
    <nav
      className={cn('flex flex-col gap-1 bg-sidebar p-2 text-sidebar-foreground', className)}
      {...props}
    />
  )
}

export function SidebarLink({ className, ...props }: Omit<ComponentProps<typeof NavLink>, 'className'> & { className?: string }) {
  return (
    <NavLink
      className={cn(
        'flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
        'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-sidebar-ring',
        'aria-[current=page]:bg-sidebar-primary aria-[current=page]:text-sidebar-primary-foreground',
        className,
      )}
      {...props}
    />
  )
}
