import type { ReactNode } from 'react'
import { I18nManager, StyleSheet } from 'react-native'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { Screen } from 'react-native-screens'
import { type MotionLevel, type NavigationMotion, REST, tabFrames } from '../../motion'
import type { TabSwitch } from '../model/types'

export type TabCardProps = {
  /** The switch this tab takes part in, and its place in it. */
  transition: TabSwitch | null
  place: 'from' | 'to'
  /** Whether it is the tab the person uses. */
  current: boolean
  motion: NavigationMotion
  level: MotionLevel
  children: ReactNode
}

/** One tab. */
export function TabCard({ transition, place, current, motion, level, children }: TabCardProps) {
  const forward = transition?.forward !== I18nManager.isRTL
  const style = useAnimatedStyle(() => {
    if (!transition) return { opacity: 1, transform: [{ translateX: REST.x }, { translateY: REST.y }, { scale: REST.scale }] }
    const progress = transition.progress.value
    const reduced = { ...REST, opacity: place === 'to' ? progress : 1 - progress }
    const { x, y, scale, opacity } = level === 'reduced' ? reduced : tabFrames(progress, forward, motion)[place]
    return { opacity, transform: [{ translateX: x }, { translateY: y }, { scale }] }
  })

  return (
    <Screen activityState={current ? 2 : transition ? 1 : 0} style={StyleSheet.absoluteFill}>
      <Animated.View aria-hidden={!current} pointerEvents={current ? 'auto' : 'none'} style={[styles.fill, style]}>
        {children}
      </Animated.View>
    </Screen>
  )
}

const styles = StyleSheet.create({ fill: { flex: 1 } })
