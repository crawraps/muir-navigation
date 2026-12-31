import type { ReactNode } from 'react'
import type { SharedValue } from 'react-native-reanimated'
import type { BackEdge } from '../../motion'

export type StackOptions = {
  /**
   * `modal` draws the screen, and those pushed from it, in the frame of a `ModalOutlet`. Without an outlet, or with
   * nothing under it, the screen is a card. Defaults to `card`.
   */
  presentation?: 'card' | 'modal'
  /** `false` lets go of the screen's content, and so its state, while it is covered. Defaults to `true`. */
  keep?: boolean
  /** `false` turns off the preview of the back gesture on this screen; going back still works. */
  gesture?: boolean
}

export type StackRoute = { key: string; options: StackOptions; render(): ReactNode }

/** What moves the two screens of a transition. */
export type TransitionValues = {
  /** 0 to 1, moved by time or by the finger. */
  progress: SharedValue<number>
  /** How far down the finger has moved. */
  drag: SharedValue<number>
  /** From where the finger let go to where the gesture ends, 0 to 1. */
  settle: SharedValue<number>
  outcome: SharedValue<'commit' | 'cancel'>
}

export type Transition = {
  /** Grows with every transition. */
  id: number
  kind: 'push' | 'pop' | 'preview'
  top: string
  below: string
  edge: BackEdge
  /** The gesture of this preview finished, so the pop that follows is its own. */
  committed: boolean
  values: TransitionValues
}

export type StackState = {
  /** The router's screens, the visible one last. */
  keys: readonly string[]
  /** What is drawn, bottom first: those, and a screen that is leaving. */
  drawn: readonly string[]
  transition: Transition | null
}
