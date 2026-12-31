import { type ReactNode, useLayoutEffect, useMemo, useRef } from 'react'
import { StyleSheet } from 'react-native'
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { type MotionLevel, type NavigationMotion, runToEnd } from '../../motion'
import type { ModalEntry } from '../../shared/modals'
import { StackScopeContext } from '../../shared/scope'

/** The screens in a frame. They are as tall as what they show, unless the frame has a height of its own. */
export function ModalContent({ session: { routes, motion, level }, open, layer }: Pick<ModalEntry, 'session' | 'open' | 'layer'>) {
  const topKey = routes.at(-1)?.key
  // The frame brings in the first screen, so only the ones after it fade
  const shownKey = useRef(topKey)
  useLayoutEffect(() => {
    shownKey.current = topKey
  })

  return routes.map(({ key, keep, content }) => {
    const isCurrent = key === topKey
    return (
      <ModalScreen active={open && isCurrent} current={isCurrent} fades={topKey !== shownKey.current} key={key} layer={layer} level={level} motion={motion}>
        {(isCurrent || keep) && content}
      </ModalScreen>
    )
  })
}

type ModalScreenProps = {
  current: boolean
  /** Whether back inside it is for its own navigators. */
  active: boolean
  /** Whether it fades in when it becomes the current one. */
  fades: boolean
  layer: number
  motion: NavigationMotion
  level: MotionLevel
  children: ReactNode
}

function ModalScreen({ current, active, fades, layer, motion, level, children }: ModalScreenProps) {
  const isFading = current && fades && level !== 'none'
  const opacity = useSharedValue(isFading ? 0 : 1)
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }))
  // The same object between renders, or the navigators inside would render again with every one of the frame's
  const scope = useMemo(() => ({ layer, depth: 1, active }), [layer, active])

  // biome-ignore lint/correctness/useExhaustiveDependencies: Only a change of the current screen starts a fade
  useLayoutEffect(() => {
    if (!isFading) return
    opacity.value = 0
    runToEnd(opacity, motion.reduced.timing, () => undefined)
    return () => {
      cancelAnimation(opacity)
      opacity.value = 1
    }
  }, [current])

  return (
    <Animated.View aria-hidden={!current} style={[current ? styles.current : styles.covered, style]}>
      <StackScopeContext value={scope}>{children}</StackScopeContext>
    </Animated.View>
  )
}

const styles = StyleSheet.create({ current: { flexGrow: 1, flexShrink: 1 }, covered: { display: 'none' } })
