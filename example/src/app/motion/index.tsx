import type { MotionStrength } from '@uilim/navigation'
import { router } from 'expo-router'
import { isSlow, motionStrength } from '../../model/settings'
import { Page } from '../../ui/page'
import { Row } from '../../ui/row'

const strengths: Array<{ value: MotionStrength; hint: string }> = [
  { value: 'system', hint: "Follows the device's setting." },
  { value: 'full', hint: 'Everything moves, whatever the device says.' },
  { value: 'reduced', hint: 'Screens fade, and do not follow the finger.' },
  { value: 'none', hint: 'Screens change at once.' },
]

export default function Motion() {
  const strength = motionStrength.use()
  const slow = isSlow.use()
  return (
    <Page hint='These change the screens opened from here only.' title='Motion'>
      <Row label='Open a screen' onPress={() => router.push('/motion/details')} />
      {strengths.map(({ value, hint }) => (
        <Row hint={hint} key={value} label={value} onPress={() => motionStrength.set(value)} selected={value === strength} />
      ))}
      <Row hint='Opening takes 800 ms; going back stays as it was.' label='Open slowly' onPress={() => isSlow.set(!slow)} selected={slow} />
    </Page>
  )
}
