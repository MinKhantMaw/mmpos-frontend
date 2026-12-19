import { create } from 'zustand'
import { stores } from '@/services/mock/stores'

type Store = (typeof stores)[number]

export const useWorkspace = create<{
  store: Store
  selectStore: (store: Store) => void
}>(set => ({
  store: stores[0],
  selectStore: store => set({ store }),
}))
