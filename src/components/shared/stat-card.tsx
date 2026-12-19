import type { ReactNode } from 'react'
import { Card, CardAction, CardHeader, CardTitle } from '@/components/ui/card'

interface StatCardProps {
  label: string
  value: ReactNode
  icon?: ReactNode
  detail?: ReactNode
}

export function StatCard({ label, value, icon, detail }: StatCardProps) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        {icon && <CardAction aria-hidden="true" className="text-primary">{icon}</CardAction>}
        <div className="min-w-0 text-2xl font-semibold wrap-anywhere tabular-nums">{value}</div>
        {detail && <div className="type-secondary col-span-full">{detail}</div>}
      </CardHeader>
    </Card>
  )
}
