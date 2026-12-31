import { createContext } from 'react'

/** Where a navigator sits among the navigators around it. */
export type StackScope = {
  /** How many navigators are around it. */
  depth: number
  /** Whether the screen it is on is the visible one. */
  active: boolean
}

export const StackScopeContext = createContext<StackScope>({ depth: 0, active: true })
