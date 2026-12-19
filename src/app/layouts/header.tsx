import { ChevronDown, Globe, Menu, Moon, PanelLeft, Store, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { stores } from '@/services/mock/stores'
import { useWorkspace } from '@/stores/workspace'
import { GlobalSearch } from './global-search'
import { Notifications, ProfileMenu } from './header-menus'

function StoreSelector() {
  const { t } = useTranslation()
  const { store, selectStore } = useWorkspace()
  const name = t(`stores.${store.name}`)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" aria-label={`${t('store')}: ${name}`} className="min-w-0 shrink justify-start px-2!">
          <Store className="size-[18px] text-primary" />
          <span className="truncate">{name}</span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {stores.map(item => (
          <DropdownMenuItem key={item.id} aria-current={item.id === store.id ? 'true' : undefined} onSelect={() => selectStore(item)}>
            <Store />{t(`stores.${item.name}`)}
            {item.id === store.id && <span className="ms-auto size-2 rounded-full bg-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function LanguageSelector() {
  const { t, i18n } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" aria-label={t('language')} className="px-2!">
          <Globe className="size-[18px]" />
          <span className="hidden xl:inline">{t(i18n.language)}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={i18n.language} onValueChange={language => void i18n.changeLanguage(language)}>
          {['en', 'my'].map(language => (
            <DropdownMenuRadioItem key={language} value={language} lang={language}>
              {t(language)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface HeaderProps {
  collapsed: boolean
  drawer: boolean
  dark: boolean
  onTheme: () => void
  onCollapse: () => void
  onMenu: () => void
}

export function Header({ collapsed, drawer, dark, onTheme, onCollapse, onMenu }: HeaderProps) {
  const { t } = useTranslation()
  return (
    <header className="sticky top-0 z-30 flex min-h-17 flex-wrap items-center gap-1 border-b bg-card px-3 py-2 md:flex-nowrap md:px-4 lg:gap-2 lg:px-6">
      <Button variant="ghost" size="icon" className="md:hidden" onClick={onMenu} aria-label={t('toggle')} aria-expanded={drawer}>
        <Menu className="size-5" />
      </Button>
      <Button variant="ghost" size="icon" className="hidden md:inline-flex" onClick={onCollapse} aria-label={t('toggle')} aria-expanded={!collapsed}>
        <PanelLeft className="size-5" />
      </Button>
      <div className="mx-1 hidden h-5 border-s md:block" />
      <div className="flex min-w-0 flex-1 md:flex-initial md:max-w-48"><StoreSelector /></div>
      <div className="order-last flex w-full items-center gap-1 md:order-none md:ms-auto md:contents">
        <GlobalSearch />
        <LanguageSelector />
        <Button variant="ghost" size="icon" onClick={onTheme} aria-label={t(dark ? 'light' : 'dark')}>
          {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
        </Button>
      </div>
      <Notifications />
      <div className="mx-1 h-6 border-s" />
      <ProfileMenu />
    </header>
  )
}
