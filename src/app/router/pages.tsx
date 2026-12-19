import { ArrowRight, ArrowUpRight, House, Monitor, SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { useWorkspace } from '@/stores/workspace'
import { modules, type ModuleId } from './navigation'
import terminal from '@/assets/terminal.svg'

export function Trail({ current, group }: { current: string; group?: string }) {
  const { t } = useTranslation()
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link to="/" className="flex items-center gap-2"><House className="size-4" />{t('home')}</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        {group && <>
          <BreadcrumbItem>{t(`groups.${group}`)}</BreadcrumbItem>
          <BreadcrumbSeparator />
        </>}
        <BreadcrumbItem><BreadcrumbPage>{current}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}

const shortcuts = ['products', 'stock', 'sales', 'customers', 'orders', 'reports'] as const

export function Welcome() {
  const { t } = useTranslation()
  const store = useWorkspace(state => state.store)
  return (
    <>
      <title>{`${t('start')} · ${t('brand')}`}</title>
      <Trail current={t('start')} />
      <Card className="flex-row items-center justify-between overflow-hidden border-primary/15 bg-accent/60 p-6 sm:px-9 sm:py-8">
        <div className="min-w-0 max-w-md space-y-6">
          <PageHeader title={t('welcome')} description={
            <p className="pt-2 text-base leading-relaxed">{t('intro', { store: t(`stores.${store.name}`) })}</p>
          } />
          <Button asChild size="lg" className="h-auto min-h-11 whitespace-normal">
            <Link to={'/' + modules.pos[0]}><Monitor />{t('open')}<ArrowRight className="ms-2" /></Link>
          </Button>
        </div>
        <img src={terminal} alt="" className="hidden w-[38%] max-w-88 sm:block" />
      </Card>
      <section className="space-y-4 pt-2">
        <h2 className="type-section-title">{t('quick')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shortcuts.map(id => {
            const [path, Icon] = modules[id]
            return (
              <Link key={id} to={'/' + path} className="group rounded-lg focus-visible:outline-2 focus-visible:outline-ring">
                <Card className="h-full gap-4 p-5 transition-colors group-hover:border-primary/50">
                  <div className="flex items-start justify-between">
                    <span className="grid size-10 place-items-center rounded-md bg-accent text-accent-foreground">
                      <Icon className="size-5" />
                    </span>
                    <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-primary" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="type-card-title">{t(`nav.${id}`)}</h3>
                    <p className="type-secondary">{t(`shortcuts.${id}`)}</p>
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      </section>
    </>
  )
}

export function Placeholder({ id, group }: { id?: ModuleId; group?: string }) {
  const { t } = useTranslation()
  const title = t(id ? `nav.${id}` : 'missing')
  const Icon = id ? modules[id][1] : SearchX
  return (
    <>
      <title>{`${title} · ${t('brand')}`}</title>
      <PageHeader title={title} breadcrumbs={<Trail current={title} group={group} />}
        description={t(id ? 'soon' : 'missingDetail')} />
      <Card className="items-center py-14">
        <Icon className="size-10 text-primary" />
        <Button asChild variant="outline"><Link to="/">{t('back')}</Link></Button>
      </Card>
    </>
  )
}
