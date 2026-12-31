import { router } from 'expo-router'
import { Counter } from '../../ui/counter'
import { Page } from '../../ui/page'
import { Row } from '../../ui/row'

export default function Note() {
  return (
    <Page hint='Swipe back slowly: the sheet follows. With two open, back returns to the first, and pressing outside closes both.' inSheet title='Note'>
      <Counter />
      <Row label='Open another over it' onPress={() => router.push('/modals/note')} />
      <Row label='Close' onPress={() => router.back()} />
    </Page>
  )
}
