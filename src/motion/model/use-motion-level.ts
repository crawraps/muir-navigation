import { useReducedMotion } from 'react-native-reanimated'
import type { MotionLevel, MotionStrength } from './types'

export function useMotionLevel(strength: MotionStrength): MotionLevel {
  const isReduced = useReducedMotion()
  if (strength !== 'system') return strength
  return isReduced ? 'reduced' : 'full'
}
