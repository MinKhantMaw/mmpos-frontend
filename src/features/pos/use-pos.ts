import { useTranslation } from 'react-i18next'
import { useStore } from 'zustand'
import { useWorkspace } from '@/stores/workspace'
import { formatDateTime, formatMMK, formatNumber } from '@/utils/format'
import { mockServices } from './services/mock-services'
import { createPosStore, type PosStore } from './store/pos-store'

const sessions = new Map<string, PosStore>()

export function usePos() {
  const store = useWorkspace(state => state.store)
  let session = sessions.get(store.id)
  if (!session) {
    session = createPosStore(store.id, mockServices)
    sessions.set(store.id, session)
  }
  return useStore(session)
}

export function usePosText() {
  const { t, i18n } = useTranslation(['pos', 'dashboard', 'translation'])
  const locale = i18n.language === 'my' ? 'my' : 'en'
  return {
    t,
    name: (key: string) => t([`pos:${key}`, `dashboard:${key}`]),
    money: (amount: bigint) => formatMMK(amount, locale),
    number: (value: number) => formatNumber(value, locale),
    date: (value: Date) => formatDateTime(value, locale),
  }
}
