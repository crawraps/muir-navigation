import type { ReactNode } from 'react'
import type { SharedValue } from 'react-native-reanimated'

export type TabItem = {
  /** The name of its route, such as `index` or `settings`. */
  name: string
}

export type TabsState = {
  /** Every route of the tabs, in the order they are declared in. Draw the ones that belong in the bar. */
  tabs: readonly TabItem[]
  /** The name of the active tab. */
  active: string
  /** For a press on a tab: opens it, or returns to its first screen when it is the active one. */
  select(name: string): void
}

/** A tab that was visited, and stays mounted from then on. */
export type TabRoute = { key: string; render(): ReactNode }

export type TabSwitch = {
  /** Grows with every switch. */
  id: number
  from: string
  to: string
  forward: boolean
  /** 0 to 1. */
  progress: SharedValue<number>
}

export type TabSwitchState = {
  active: string
  transition: TabSwitch | null
}
