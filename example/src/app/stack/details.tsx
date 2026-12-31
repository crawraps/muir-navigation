import { router } from 'expo-router'
import { Counter } from '../../ui/counter'
import { Page } from '../../ui/page'
import { Row } from '../../ui/row'

export default function Details() {
  return (
    <Page hint='Swipe back slowly, then let go or return to the edge.' title='Details'>
      <Counter />
      <Row label='Open another' onPress={() => router.push('/stack/details')} />
      <Row hint='Back then skips this one.' label='Replace with another' onPress={() => router.replace('/stack/details')} />
      <Row label='Back to the start' onPress={() => router.dismissAll()} />
    </Page>
  )
}
