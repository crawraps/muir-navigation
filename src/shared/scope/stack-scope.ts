import { createContext } from 'react'

/** Where a navigator sits among the navigators around it. */
export type StackScope = {
  /** 0 for the page, more for what is in a modal. The higher one is on top. */
  layer: number
  /** How many navigators are around it. */
  depth: number
  /** Whether the screen it is on is the visible one. */
  active: boolean
}

export const StackScopeContext = createContext<StackScope>({ layer: 0, depth: 0, active: true })
