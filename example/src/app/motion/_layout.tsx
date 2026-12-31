import type { MotionOverrides } from '@uilim/navigation'
import { Stack } from '@uilim/navigation/expo-router'
import { isSlow, motionStrength } from '../../model/settings'

const slow: MotionOverrides = { push: { timing: { duration: 800, curve: [0.2, 0, 0, 1] } } }

export default function Layout() {
  return <Stack motion={isSlow.use() ? slow : undefined} motionStrength={motionStrength.use()} />
}
