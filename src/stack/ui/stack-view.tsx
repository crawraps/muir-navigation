import { type ReactNode, use, useLayoutEffect, useMemo, useRef } from 'react'
import { StyleSheet } from 'react-native'
import { ScreenContainer } from 'react-native-screens'
import { splitRoutes, useModalSession } from '../../modal'
import { type MotionOverrides, type MotionStrength, mergeMotion, useMotionLevel } from '../../motion'
import { StackScopeContext } from '../../shared/scope'
import type { StackRoute } from '../model/types'
import { useStack } from '../model/use-stack'
import { Card } from './card'

export type StackMotionProps = {
  /** Changes to the default motion. Keep the object the same between renders. */
  motion?: MotionOverrides
  /** How much moves; `system`, the default, follows the device's setting. */
  motionStrength?: MotionStrength
}

export type StackViewProps = StackMotionProps & {
  /** The screens, the visible one last. */
  routes: readonly StackRoute[]
  /** Goes back from the screen with this key, by one screen or more. */
  pop(key: string, count?: number): void
  isGuarded(key: string): boolean
  /** Prepares the content of a screen to be drawn outside of the stack. */
  carry?(content: ReactNode): ReactNode
}

/** Draws a stack of screens. It knows nothing of the router. */
export function StackView({ routes: all, pop, isGuarded, carry = content => content, motion: overrides, motionStrength = 'system' }: StackViewProps) {
  const motion = useMemo(() => mergeMotion(overrides), [overrides])
  const level = useMotionLevel(motionStrength)
  const { cards, modals } = splitRoutes(all)
  const top = modals.at(-1)
  const isInFrame = useModalSession(
    top
      ? {
          routes: modals.map(({ key, options, render }) => ({ key, keep: options.keep !== false, content: carry(render()) })),
          guarded: modals.some(({ key }) => isGuarded(key)),
          motion,
          level,
          pop: () => pop(top.key),
          popAll: () => pop(top.key, modals.length),
        }
      : null,
  )
  const routes = isInFrame ? cards : all
  const { drawn, keys, transition } = useStack({ routes, motion, level, pop, isGuarded })
  const scope = use(StackScopeContext)

  // The router forgets a popped screen at once, so what it last drew is kept until the animation ends
  const contents = useRef(new Map<string, ReactNode>())
  const rendered = new Map(routes.map(route => [route.key, route.render()]))
  useLayoutEffect(() => {
    const kept = [...contents.current].filter(([key]) => drawn.includes(key))
    contents.current = new Map([...kept, ...rendered])
  })

  return (
    <ScreenContainer style={styles.fill}>
      {drawn.map(key => {
        const isCurrent = key === keys.at(-1)
        const place = key === transition?.top ? 'top' : key === transition?.below ? 'below' : null
        const options = routes.find(route => route.key === key)?.options
        const isMounted = isCurrent || place !== null || options?.keep !== false
        return (
          <Card
            // The next one down stays attached, ready for a back gesture
            attached={place !== null || keys.indexOf(key) >= keys.length - 2}
            current={isCurrent}
            key={key}
            level={level}
            motion={motion}
            place={place ?? 'top'}
            transition={place && transition}
          >
            <StackScopeContext value={{ layer: scope.layer, depth: scope.depth + 1, active: scope.active && isCurrent }}>
              {isMounted && (rendered.get(key) ?? contents.current.get(key))}
            </StackScopeContext>
          </Card>
        )
      })}
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({ fill: { flex: 1 } })
