import { router } from 'expo-router'
import { Counter } from '../../ui/counter'
import { Page } from '../../ui/page'
import { Row } from '../../ui/row'

export default function Start() {
  return (
    <Page hint='Press the counter, open a screen and come back: the count is still there.' title='Stack'>
      <Counter />
      <Row label='Open a screen' onPress={() => router.push('/stack/details')} />
      <Row hint='Back works, but nothing follows the finger.' label='Open one without a preview' onPress={() => router.push('/stack/still')} />
      <Row hint='It lets go of its state while it is covered.' label='Open one that forgets' onPress={() => router.push('/stack/forgetful')} />
    </Page>
  )
}
