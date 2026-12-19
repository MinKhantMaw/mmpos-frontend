import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { DataTable } from '@/components/shared/data-table'
import { SearchField } from '@/components/shared/search-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { fieldError } from '@/lib/utils'
import { Editor, Field, InventoryHeader, Status } from '../inventory/controls'
import { useCatalog } from '../inventory/use-catalog'
import { useInventory } from '../inventory/store'
import { categorySchema, type Category } from '../products/catalog'

function CategoryEditor({ category, close }: { category?: Category; close: () => void }) {
  const { t, name } = useCatalog()
  const { categories, saveCategory } = useInventory()
  const { control, register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(categorySchema(categories, category?.id)),
    defaultValues: {
      name: category ? name(category) : '', description: category?.description ?? '', isActive: category?.isActive ?? true,
    },
  })
  return (
    <Editor title={t(category ? 'editCategory' : 'addCategory')} close={close} submit={handleSubmit(values => {
      if (category && values.name === name(category)) values.name = category.name
      saveCategory(values, category?.id)
      toast.success(t('saved'))
      close()
    })}>
      <Field id="name" label={t('categoryName')} error={errors.name?.message}>
        <Input id="name" {...register('name')} {...fieldError('name', !!errors.name)} />
      </Field>
      <Field id="active" label={t('active')}>
        <Controller control={control} name="isActive" render={({ field }) =>
          <Switch id="active" checked={field.value} onCheckedChange={field.onChange} />} />
      </Field>
      <div className="col-span-full">
        <Field id="description" label={t('description')}><Textarea id="description" {...register('description')} /></Field>
      </div>
    </Editor>
  )
}

export default function CategoriesPage() {
  const { categories, products, deleteCategory } = useInventory()
  const { t, name, number } = useCatalog()
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState<Category | 'new' | null>(null)
  const [removing, setRemoving] = useState<Category>()
  const rows = categories.filter(item => name(item).toLowerCase().includes(query.toLowerCase().trim()))
  return <>
    <InventoryHeader page="categories" actions={<Button onClick={() => setEditor('new')}><Plus />{t('addCategory')}</Button>} />
    <SearchField className="max-w-md bg-card" placeholder={t('findCategory')} value={query} onChange={event => setQuery(event.target.value)} />
    <DataTable rows={rows} label={t('translation:nav.categories')} rowKey={row => row.id} columns={[
      { id: 'name', header: t('categoryName'), className: 'ps-4 py-4 font-medium', cell: name },
      { id: 'description', header: t('description'), className: 'max-w-xs whitespace-normal wrap-anywhere', cell: row => row.description || '—' },
      { id: 'products', header: t('products'), cell: row => number(products.filter(product => product.categoryId === row.id).length) },
      { id: 'status', header: t('dashboard:status'), cell: row => <Status value={row.isActive ? 'active' : 'inactive'} /> },
      { id: 'actions', header: t('actions'), cell: row => <>
        <Button variant="ghost" size="icon" aria-label={`${t('edit')} ${name(row)}`} onClick={() => setEditor(row)}><Pencil /></Button>
        <Button variant="ghost" className="text-destructive" size="icon" aria-label={`${t('delete')} ${name(row)}`}
          onClick={() => setRemoving(row)}><Trash2 /></Button>
      </> },
    ]} />
    {editor && <CategoryEditor category={editor === 'new' ? undefined : editor} close={() => setEditor(null)} />}
    {removing && <ConfirmDialog open destructive title={t('deleteCategory')} description={name(removing)}
      onOpenChange={() => setRemoving(undefined)} confirmLabel={t('delete')} onConfirm={() => {
        const error = deleteCategory(removing.id)
        if (error) toast.error(t(error))
        else toast.success(t('deleted'))
        setRemoving(undefined)
      }} />}
  </>
}
