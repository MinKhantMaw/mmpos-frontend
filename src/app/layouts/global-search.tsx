import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { groups, modules } from '@/app/router/navigation'
import { SearchField } from '@/components/shared/search-field'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

export function GlobalSearch() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const matches = groups.flatMap(group => group.items).filter(id =>
    t(`nav.${id}`).toLowerCase().includes(query.trim().toLowerCase()),
  )

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return
        setOpen(true)
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  function close() {
    setOpen(false)
    setQuery('')
  }

  return (
    <Dialog open={open} onOpenChange={value => value ? setOpen(true) : close()}>
      <DialogTrigger aria-label={t('find')} aria-keyshortcuts="Control+k Meta+k"
        className="@container flex h-9 min-w-9 flex-1 items-center justify-center gap-2 rounded-md border bg-background px-2 text-sm text-muted-foreground hover:border-ring md:mx-auto md:max-w-96">
        <Search className="size-4 shrink-0" />
        <span className="hidden flex-1 truncate text-start @min-[6rem]:block">{t('find')}</span>
        <kbd className="ms-auto hidden rounded border bg-card px-1.5 text-xs lg:block">{t('shortcut')}</kbd>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{t('find')}</DialogTitle>
        <SearchField value={query} onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && matches.length) {
              navigate('/' + modules[matches[0]][0])
              close()
            }
          }}
        />
        <div className="max-h-[50dvh] overflow-y-auto">
          {!matches.length && <p role="status" className="type-secondary">{t('empty')}</p>}
          {matches.map(id => {
            const [path, Icon] = modules[id]
            return (
              <Link key={id} to={'/' + path} onClick={close}
                className="flex items-center gap-3 rounded-md p-3 text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none">
                <Icon className="size-4" />{t(`nav.${id}`)}
              </Link>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}
