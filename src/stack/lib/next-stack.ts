import { makeMutable } from 'react-native-reanimated'
import type { BackEdge } from '../../motion'
import type { StackState, Transition } from '../model/types'

let lastId = 0

function createTransition(kind: Transition['kind'], top: string, below: string, edge: BackEdge = 'left'): Transition {
  // Its own values, so a new transition never shows a frame of the one before
  const values = { progress: makeMutable(0), drag: makeMutable(0), settle: makeMutable(0), outcome: makeMutable<'commit' | 'cancel'>('cancel') }
  lastId += 1
  return { id: lastId, kind, top, below, edge, committed: false, values }
}

export function firstStack(keys: readonly string[]): StackState {
  return { keys, drawn: keys, transition: null }
}

function isSame(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((key, index) => key === b[index])
}

/** The stack after the router's screens changed. A running transition ends at once, unless this change is the pop it previewed. */
export function nextStack(stack: StackState, keys: readonly string[]): StackState {
  if (isSame(stack.keys, keys)) return stack

  const from = stack.keys.at(-1)
  const to = keys.at(-1)
  const { transition } = stack
  if (from === undefined || to === undefined) return firstStack(keys)
  // Only covered screens changed
  if (from === to) return { keys, drawn: keys, transition: transition && keys.includes(transition.below) ? transition : null }

  if (stack.keys.includes(to)) {
    const isPreviewed = transition?.committed && transition.top === from && transition.below === to
    return { keys, drawn: [...keys, from], transition: isPreviewed ? transition : createTransition('pop', from, to) }
  }
  // A replaced screen stays under the new one until it is covered
  const drawn = keys.includes(from) ? keys : [...keys.slice(0, -1), from, to]
  return { keys, drawn, transition: createTransition('push', to, from) }
}

/** Starts a back gesture on the visible screen. */
export function startPreview(stack: StackState, edge: BackEdge): StackState {
  const [below, top] = stack.keys.slice(-2)
  if (below === undefined || top === undefined) return stack
  return { keys: stack.keys, drawn: stack.keys, transition: createTransition('preview', top, below, edge) }
}

/** The gesture of a preview finished: the pop that comes next carries it on. */
export function commitPreview(stack: StackState, id: number): StackState {
  const { transition } = stack
  return transition?.id === id ? { ...stack, transition: { ...transition, committed: true } } : stack
}

/** Ends a transition, if it is still the one with this ID. */
export function finishTransition(stack: StackState, id: number): StackState {
  return stack.transition?.id === id ? firstStack(stack.keys) : stack
}
