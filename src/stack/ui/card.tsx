import type { ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { Screen } from 'react-native-screens'
import { type MotionLevel, type NavigationMotion, REST } from '../../motion'
import { transitionFrames } from '../lib/transition-frames'
import type { Transition } from '../model/types'

export type CardProps = {
  /** The transition this screen takes part in, and its place in it. */
  transition: Transition | null
  place: 'top' | 'below'
  /** `false` takes the screen out of the native view tree; it stays mounted. */
  attached: boolean
  /** Whether it is the screen the person uses. */
  current: boolean
  motion: NavigationMotion
  level: MotionLevel
  children: ReactNode
}

/** One screen of the stack. */
export function Card({ transition, place, attached, current, motion, level, children }: CardProps) {
  const style = useAnimatedStyle(() => {
    const { x, y, scale, opacity } = transition ? transitionFrames(transition, motion, level)[place] : REST
    return { opacity, transform: [{ translateX: x }, { translateY: y }, { scale }] }
  })

  return (
    <Screen activityState={current ? 2 : attached ? 1 : 0} style={StyleSheet.absoluteFill}>
      <Animated.View aria-hidden={!current} pointerEvents={current ? 'auto' : 'none'} style={[styles.fill, style]}>
        {children}
      </Animated.View>
    </Screen>
  )
}

const styles = StyleSheet.create({ fill: { flex: 1 } })
