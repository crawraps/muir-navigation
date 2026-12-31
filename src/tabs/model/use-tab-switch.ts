import { useLayoutEffect, useState } from 'react'
import { cancelAnimation } from 'react-native-reanimated'
import { type MotionLevel, type NavigationMotion, runToEnd } from '../../motion'
import { finishSwitch, nextTabs } from '../lib/next-tabs'
import type { TabSwitch, TabSwitchState } from './types'

/** Animates from one active tab to the next. `order` holds the visited tabs, in the order of the bar. */
export function useTabSwitch(active: string, order: readonly string[], motion: NavigationMotion, level: MotionLevel): TabSwitch | null {
  const [stored, setState] = useState<TabSwitchState>({ active, transition: null })
  const next = nextTabs(stored, active, order)
  const state = next !== stored && level === 'none' ? { active, transition: null } : next
  if (state !== stored) setState(state)

  const { transition } = state
  // biome-ignore lint/correctness/useExhaustiveDependencies: A running animation keeps the timing it started with
  useLayoutEffect(() => {
    if (!transition) return
    const { timing } = level === 'reduced' ? motion.reduced : motion.tab
    runToEnd(transition.progress, timing, () => setState(current => finishSwitch(current, transition.id)))
    return () => cancelAnimation(transition.progress)
  }, [transition])

  return transition
}
