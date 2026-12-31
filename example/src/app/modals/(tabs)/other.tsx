import { router } from 'expo-router'
import { Page } from '../../../ui/page'
import { Row } from '../../../ui/row'

export default function Other() {
  return (
    <Page hint='Close the note: this tab is still open.' title='Other'>
      <Row label='Open a note' onPress={() => router.push('/modals/note')} />
    </Page>
  )
}
