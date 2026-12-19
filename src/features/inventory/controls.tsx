import type { ReactNode } from 'react'
import { fieldError } from '@/lib/utils'
import { useTranslation } from 'react-i18next'
import { Trail } from '@/app/router/pages'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

export function InventoryHeader({ page, actions, description }: {
  page: 'products' | 'categories' | 'stock' | 'transfers' | 'adjustments'
  actions?: ReactNode
  description?: string
}) {
  const { t } = useTranslation('inventory')
  const title = t(`translation:nav.${page}`)
  return <>
    <title>{`${title} · ${t('translation:brand')}`}</title>
    <PageHeader title={title} description={description ?? t(`${page}Intro`)} actions={actions}
      breadcrumbs={<Trail current={title} group={page === 'products' || page === 'categories' ? 'catalog' : 'inventory'} />} />
  </>
}

export function Choice({ label, value, options, onChange, all, id, invalid = false }: {
  label: string
  value: string
  options: { id: string; label: string }[]
  onChange: (value: string) => void
  all?: string
  id?: string
  invalid?: boolean
}) {
  return (
    <Select value={value || (all ? '*' : '')} onValueChange={next => onChange(next === '*' ? '' : next)}>
      <SelectTrigger id={id} aria-label={label} {...(id && fieldError(id, invalid))}
        className="w-full min-w-0 bg-card [&_[data-slot=select-value]]:truncate">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent position="popper" className="max-w-[90vw]">
        {all && <SelectItem value="*">{all}</SelectItem>}
        {options.map(option => <SelectItem key={option.id} value={option.id}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

export function Field({ id, label, error, children }: {
  id: string; label: string; error?: string; children: ReactNode
}) {
  const { t } = useTranslation('inventory')
  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{t(error)}</p>}
    </div>
  )
}

export function Editor({ title, close, children, submit, action }: {
  title: string; close: () => void; children: ReactNode
  submit: React.FormEventHandler<HTMLFormElement>; action?: string
}) {
  const { t } = useTranslation('inventory')
  return (
    <Dialog open onOpenChange={close}>
      <DialogContent aria-describedby={undefined} className="min-w-0 p-4 sm:max-w-xl sm:p-6">
        <DialogTitle className="pe-6">{title}</DialogTitle>
        <form noValidate onSubmit={submit} className="grid min-w-0 gap-4 sm:grid-cols-2">
          {children}
          <div className="col-span-full flex flex-wrap justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={close}>{t('translation:cancel')}</Button>
            <Button type="submit">{action ?? t('save')}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const tones = {
  active: 'success', inactive: 'neutral', inStock: 'success', low: 'warning', out: 'error',
  completed: 'success', draft: 'info', cancelled: 'neutral',
} as const

export function Status({ value }: { value: keyof typeof tones }) {
  const { t } = useTranslation('inventory')
  return <StatusBadge tone={tones[value]}>{t(value)}</StatusBadge>
}
