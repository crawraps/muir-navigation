import { createContext } from 'react'

/** Where a stack sits among the stacks around it. */
export type StackScope = {
  /** How many stacks are around it. */
  depth: number
  /** Whether the screen it is on is the visible one. */
  active: boolean
}

export const StackScopeContext = createContext<StackScope>({ depth: 0, active: true })
