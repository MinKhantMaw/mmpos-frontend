import { useState } from 'react'
import { Bell, ChevronDown, LogOut, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { notifications } from '@/services/mock/notifications'
import { profile } from '@/services/mock/profile'
import { formatNumber } from '@/utils/format'

export function Notifications() {
  const { t, i18n } = useTranslation()
  const [items, setItems] = useState(notifications)
  const count = items.filter(item => !item.read).length
  const unread = t('unread', { total: formatNumber(count, i18n.language === 'my' ? 'my' : 'en') })
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" className="relative" aria-label={`${t('notifications')}, ${unread}`}>
          <Bell className="size-[19px]" />
          {count > 0 && <span className="absolute end-2 top-1.5 size-2 rounded-full bg-destructive ring-2 ring-card" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[92vw]">
        <DropdownMenuLabel>{t('notifications')} · {unread}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.map(item => (
          <DropdownMenuItem
            key={item.id}
            disabled={item.read}
            className="py-3 data-disabled:opacity-75"
            onSelect={event => {
              event.preventDefault()
              setItems(items.map(entry => entry.id === item.id ? { ...entry, read: true } : entry))
            }}
          >
            <span className={item.read ? 'size-2 shrink-0' : 'size-2 shrink-0 rounded-full bg-primary'} />
            {t(`messages.${item.id}`)}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={!count} className="justify-center text-primary" onSelect={() => setItems(items.map(item => ({ ...item, read: true })))}>
          {t('readAll')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function ProfileMenu() {
  const { t } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" aria-label={t('profile')} className="h-auto p-1!">
          <Avatar><AvatarFallback className="bg-accent font-semibold text-accent-foreground">{profile.initials}</AvatarFallback></Avatar>
          <span className="hidden text-start xl:block">
            {profile.name}
            <span className="block text-xs text-muted-foreground">{t(profile.role)}</span>
          </span>
          <ChevronDown className="hidden text-muted-foreground md:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          {profile.name} · {t(profile.role)}
          <span className="block text-xs font-normal text-muted-foreground">{profile.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => toast(profile.name, { description: profile.email })}>
          <UserRound />{t('profile')}
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => toast.info(t('demo'))}>
          <LogOut />{t('signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
