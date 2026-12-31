import { router } from 'expo-router'
import { Counter } from '../../../ui/counter'
import { Page } from '../../../ui/page'
import { Row } from '../../../ui/row'

export default function Start() {
  return (
    <Page hint='A sheet covers the bar, and the tab under it stays as it is.' title='Modals'>
      <Counter />
      <Row label='Open a note' onPress={() => router.push('/modals/note')} />
      <Row hint='Back goes a step back before it closes the sheet.' label='Open one with steps' onPress={() => router.push('/modals/steps')} />
      <Row hint='Back asks, and pressing outside does nothing.' label='Open a guarded one' onPress={() => router.push('/modals/guarded')} />
    </Page>
  )
}
