import { makeMutable } from 'react-native-reanimated'
import type { TabSwitchState } from '../model/types'

let lastId = 0

/** The tabs after another one became active. A running switch ends at once. */
export function nextTabs(state: TabSwitchState, active: string, order: readonly string[]): TabSwitchState {
  if (state.active === active) return state
  lastId += 1
  const forward = order.indexOf(active) > order.indexOf(state.active)
  return { active, transition: { id: lastId, from: state.active, to: active, forward, progress: makeMutable(0) } }
}

/** Ends a switch, if it is still the one with this ID. */
export function finishSwitch(state: TabSwitchState, id: number): TabSwitchState {
  return state.transition?.id === id ? { ...state, transition: null } : state
}
