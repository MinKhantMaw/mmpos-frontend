import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function PageContainer({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('mx-auto w-full min-w-0 max-w-screen-2xl space-y-6 p-4 sm:p-6 lg:p-8', className)}
      {...props}
    />
  )
}
