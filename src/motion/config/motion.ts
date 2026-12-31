import type { NavigationMotion } from '../model/types'

/** The default motion. */
export const motion: NavigationMotion = {
  tab: { timing: { duration: 135, curve: [0.2, 0, 0, 1] }, distance: 30, fade: 0.6 },
  slide: { distance: 30, fade: 0.65 },
  push: { timing: { duration: 200, curve: [0, 0.45, 0.42, 1] } },
  pop: { timing: { duration: 165, curve: [0.8, 0, 1, 0.78] } },
  covered: { scale: 0.98 },
  preview: {
    scale: 0.9,
    shift: 8,
    follow: 0.1,
    maxFollow: 24,
    commit: { duration: 165, curve: [0.3, 0, 0.8, 0.15] },
    cancel: { spring: { bounce: 0.2, duration: 100 } },
  },
  reduced: { timing: { duration: 100, curve: [0, 0, 1, 1] } },
}
