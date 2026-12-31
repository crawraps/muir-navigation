import { Counter } from '../../ui/counter'
import { Page } from '../../ui/page'

export default function Start() {
  return (
    <Page hint='Turn the device: the bar moves from below to the side, and the count stays. Back in another tab returns here first.' title='Start'>
      <Counter />
    </Page>
  )
}
