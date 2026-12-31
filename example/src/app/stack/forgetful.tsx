import { router } from 'expo-router'
import { Counter } from '../../ui/counter'
import { Page } from '../../ui/page'
import { Row } from '../../ui/row'

export default function Forgetful() {
  return (
    <Page hint='Press the counter, open a screen and come back: the count starts again.' title='Forgetful'>
      <Counter />
      <Row label='Open a screen' onPress={() => router.push('/stack/details')} />
    </Page>
  )
}
