import { motion } from '../config/motion'
import type { MotionOverrides, NavigationMotion } from '../model/types'

/** The default motion with some values changed; a timing is replaced whole. */
export function mergeMotion(overrides: MotionOverrides | undefined): NavigationMotion {
  if (!overrides) return motion
  const parts = Object.entries(motion).map(([part, values]) => [part, { ...values, ...overrides[part as keyof NavigationMotion] }])
  return Object.fromEntries(parts) as NavigationMotion
}
