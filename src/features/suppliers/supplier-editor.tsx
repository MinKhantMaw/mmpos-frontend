import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { supplierSchema, type Supplier, type SupplierInput } from './supplier'
import { useSuppliers } from './store'

const blank: SupplierInput = {
  supplierName: '', contactPerson: '', phone: '', email: '', address: '', city: '', notes: '', status: 'active',
}

export function SupplierEditor({ supplier, close }: { supplier?: Supplier; close: () => void }) {
  const { t } = useTranslation('suppliers')
  const save = useSuppliers(state => state.saveSupplier)
  const { register, control, handleSubmit, formState: { errors } } = useForm<SupplierInput>({
    resolver: zodResolver(supplierSchema), defaultValues: supplier ?? blank,
  })

  return <Dialog open onOpenChange={close}>
    <DialogContent aria-describedby={undefined} className="min-w-0 p-4 sm:max-w-xl sm:p-6">
      <DialogTitle className="pe-6">{t(supplier ? 'edit' : 'add')}</DialogTitle>
      <form noValidate className="grid min-w-0 gap-4 sm:grid-cols-2" onSubmit={handleSubmit(values => {
        save(values, supplier?.id)
        toast.success(t('saved'))
        close()
      })}>
        {(['supplierName', 'contactPerson', 'phone', 'email', 'city'] as const).map(key => {
          const error = errors[key]?.message
          return <div key={key} className="min-w-0 space-y-2">
            <Label htmlFor={key}>{t(key)}{key === 'supplierName' && ' *'}</Label>
            <Input id={key} {...register(key)} required={key === 'supplierName'}
              type={key === 'phone' ? 'tel' : key === 'email' ? 'email' : 'text'}
              aria-invalid={!!error} aria-describedby={error ? `${key}-error` : undefined} />
            {error && <p id={`${key}-error`} role="alert" className="text-sm text-destructive">{t(error)}</p>}
          </div>
        })}
        <div className="flex items-center gap-3">
          <Controller name="status" control={control} render={({ field }) =>
            <Switch id="active" checked={field.value === 'active'}
              onCheckedChange={checked => field.onChange(checked ? 'active' : 'inactive')} />} />
          <Label htmlFor="active">{t('active')}</Label>
        </div>
        {(['address', 'notes'] as const).map(key => <div key={key} className="col-span-full min-w-0 space-y-2">
          <Label htmlFor={key}>{t(key)}</Label>
          <Textarea id={key} {...register(key)} />
        </div>)}
        <div className="col-span-full flex flex-wrap justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" onClick={close}>{t('translation:cancel')}</Button>
          <Button type="submit">{t('save')}</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
}
