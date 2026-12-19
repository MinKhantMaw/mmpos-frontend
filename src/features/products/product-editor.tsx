import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { useInventory } from '../inventory/store'
import { useCatalog } from '../inventory/use-catalog'
import { fieldError } from '@/lib/utils'
import { Choice, Editor, Field } from '../inventory/controls'
import { productSchema, units, type CatalogProduct, type ProductInput } from './catalog'

export function ProductEditor({ product, close }: { product?: CatalogProduct; close: () => void }) {
  const { products, categories, saveProduct } = useInventory()
  const { t, categoryOptions, name } = useCatalog()
  const [image, setImage] = useState(product?.image)
  const [reading, setReading] = useState(false)
  const { register, control, handleSubmit, formState: { errors } } = useForm<ProductInput>({
    resolver: zodResolver(productSchema(products, categories, product?.id), undefined, { raw: true }),
    defaultValues: {
      name: product ? name(product) : '', sku: product?.sku ?? '', barcode: product?.barcode ?? '',
      description: product?.description ?? '', categoryId: product?.categoryId ?? '', unit: product?.unit ?? 'piece',
      sellingPrice: product?.sellingPrice.toString() ?? '', costPrice: product?.costPrice.toString() ?? '',
      minimumStockLevel: product?.minimumStockLevel.toString() ?? '0', isActive: product?.isActive ?? true,
    },
  })

  function preview(file?: File) {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error(t('invalidImage'))
      return
    }
    const reader = new FileReader()
    setReading(true)
    reader.onloadend = () => {
      if (typeof reader.result === 'string') setImage(reader.result)
      else toast.error(t('invalidImage'))
      setReading(false)
    }
    reader.readAsDataURL(file)
  }

  return (
    <Editor title={t(product ? 'editProduct' : 'addProduct')} close={close} submit={handleSubmit(values => {
      if (reading) return
      if (product && values.name.trim() === name(product)) values.name = product.name
      saveProduct(values, product?.id, image)
      toast.success(t('saved'))
      close()
    })}>
      {(['name', 'sku', 'barcode'] as const).map(key => (
        <Field key={key} id={key} label={t(key)} error={errors[key]?.message}>
          <Input id={key} {...register(key)} {...fieldError(key, !!errors[key])} />
        </Field>
      ))}
      <Field id="categoryId" label={t('category')} error={errors.categoryId?.message}>
        <Controller control={control} name="categoryId" render={({ field }) =>
          <Choice id="categoryId" label={t('category')} invalid={!!errors.categoryId}
            options={categoryOptions} value={field.value} onChange={field.onChange} />} />
      </Field>
      <Field id="unit" label={t('unit')} error={errors.unit?.message}>
        <Controller control={control} name="unit" render={({ field }) =>
          <Choice id="unit" label={t('unit')} invalid={!!errors.unit} value={field.value} onChange={field.onChange}
            options={units.map(id => ({ id, label: t(`pos:${id}`) }))} />} />
      </Field>
      {(['minimumStockLevel', 'costPrice', 'sellingPrice'] as const).map(key => (
        <Field key={key} id={key} label={t(key)} error={errors[key]?.message}>
          <Input id={key} inputMode="numeric" {...register(key)} {...fieldError(key, !!errors[key])} />
        </Field>
      ))}
      <Field id="description" label={t('description')}>
        <Textarea id="description" {...register('description')} />
      </Field>
      <Field id="image" label={t('image')}>
        <Input id="image" type="file" disabled={reading} accept="image/jpeg,image/png,image/webp"
          onChange={event => preview(event.target.files?.[0])} />
        {image && <div className="flex flex-wrap gap-2">
          <img src={image} alt={t('image')} className="size-12 rounded-md object-cover" />
          <Button type="button" variant="ghost" onClick={() => setImage(undefined)}>{t('removeImage')}</Button>
        </div>}
      </Field>
      <Field id="isActive" label={t('active')}>
        <Controller control={control} name="isActive" render={({ field }) =>
          <Switch id="isActive" checked={field.value} onCheckedChange={field.onChange} />} />
      </Field>
    </Editor>
  )
}
