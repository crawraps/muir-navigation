import { createContext, use } from 'react'
import type { TabsState } from './types'

export const TabsContext = createContext<TabsState | null>(null)

/** The tabs around this component: for their layout, or anything inside it. */
export function useTabs(): TabsState {
  const tabs = use(TabsContext)
  if (!tabs) throw new Error('useTabs has to be used inside the layout of Tabs.')
  return tabs
}
