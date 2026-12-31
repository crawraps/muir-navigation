import { use, useId, useLayoutEffect, useRef, useState } from 'react'
import { cancelAnimation } from 'react-native-reanimated'
import { type Scrub, useBackController } from '../../back'
import { type MotionLevel, type NavigationMotion, runToEnd } from '../../motion'
import { StackScopeContext } from '../../shared/scope'
import { commitPreview, finishTransition, firstStack, nextStack, startPreview } from '../lib/next-stack'
import type { StackRoute, StackState, Transition } from './types'

export type StackModel = {
  routes: readonly StackRoute[]
  motion: NavigationMotion
  level: MotionLevel
  /** Goes back from the route with this key. */
  pop(key: string): void
  /** Whether the route with this key asks before it is removed. */
  isGuarded(key: string): boolean
}

/** Follows the router's screens, animates between them, and takes back. */
export function useStack({ routes, motion, level, pop, isGuarded }: StackModel): StackState {
  const keys = routes.map(route => route.key)
  const [stored, setStack] = useState(() => firstStack(keys))
  const next = nextStack(stored, keys)
  const stack = next !== stored && level === 'none' ? firstStack(keys) : next
  if (stack !== stored) setStack(stack)

  const { transition } = stack
  const finish = (id: number) => setStack(current => finishTransition(current, id))

  /** The newest transition on screen, for a gesture that outlives its own. */
  const newestId = useRef(0)
  useLayoutEffect(() => {
    if (transition) newestId.current = Math.max(newestId.current, transition.id)
  }, [transition])

  // biome-ignore lint/correctness/useExhaustiveDependencies: A running animation keeps the timing it started with
  useLayoutEffect(() => {
    if (!transition || transition.kind === 'preview') return
    const { progress } = transition.values
    const { timing } = level === 'reduced' ? motion.reduced : motion[transition.kind]
    runToEnd(progress, timing, () => finish(transition.id))
    return () => cancelAnimation(progress)
  }, [transition])

  /** For the end of a gesture, which began some renders ago. */
  const latestIsGuarded = useRef(isGuarded)
  useLayoutEffect(() => {
    latestIsGuarded.current = isGuarded
  })

  const controller = useBackController()
  const { layer, depth, active } = use(StackScopeContext)
  const id = useId()
  const top = routes.at(-1)

  useLayoutEffect(() => () => controller?.remove(id), [controller, id])

  // Again after every render, so that back always sees the screens as they are
  useLayoutEffect(() => {
    if (!top) return
    controller?.update(id, {
      layer,
      depth,
      active,
      canGoBack: routes.length > 1,
      back: () => pop(top.key),
      preview(edge) {
        if (level !== 'full' || top.options.gesture === false || isGuarded(top.key)) return null
        const { transition: started } = startPreview(stack, edge)
        if (!started) return null
        setStack(current => ({ ...current, drawn: current.keys, transition: started }))
        return createScrub(started)
      },
    })
  })

  function createScrub(started: Transition): Scrub {
    const { progress, drag, settle, outcome } = started.values
    const isReplaced = () => newestId.current > started.id
    const end = (result: 'commit' | 'cancel') => {
      outcome.value = result
      runToEnd(settle, motion.preview[result], () => finish(started.id))
    }
    return {
      progress(value, distance) {
        progress.value = Math.min(1, Math.max(0, value))
        drag.value = distance
      },
      commit() {
        // Another screen has come under the finger
        if (isReplaced()) return
        if (latestIsGuarded.current(started.top)) end('cancel')
        else {
          end('commit')
          setStack(current => commitPreview(current, started.id))
        }
        // A guard hears of it here
        pop(started.top)
      },
      cancel() {
        if (!isReplaced()) end('cancel')
      },
    }
  }

  return stack
}
