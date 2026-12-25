import { Easing, ReduceMotion, type SharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import type { Timing } from '../model/types'

/** Moves a value from where it is to 1, and calls `onEnd` unless something else moves it first. */
export function runToEnd(value: SharedValue<number>, timing: Timing, onEnd: () => void) {
  const callback = (finished?: boolean) => {
    'worklet'
    if (finished) scheduleOnRN(onEnd)
  }
  // The caller has already decided how much motion there is
  const reduceMotion = ReduceMotion.Never

  if ('spring' in timing) {
    const { bounce, duration } = timing.spring
    value.value = withSpring(1, { duration, dampingRatio: 1 - bounce, reduceMotion }, callback)
  } else {
    value.value = withTiming(1, { duration: timing.duration, easing: Easing.bezier(...timing.curve), reduceMotion }, callback)
  }
}
