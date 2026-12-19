import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description?: ReactNode
  breadcrumbs?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ title, description, breadcrumbs, actions }: PageHeaderProps) {
  return (
    <header className="space-y-3">
      {breadcrumbs}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1 wrap-anywhere">
          <h1 className="type-page-title">{title}</h1>
          {description && <div className="type-secondary">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}
