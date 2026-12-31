import { router } from 'expo-router'
import { Page } from '../../../ui/page'
import { Row } from '../../../ui/row'

export default function Search() {
  return (
    <Page hint='This tab has a stack of its own.' title='Search'>
      <Row label='Open a result' onPress={() => router.push('/tabs/search/result')} />
    </Page>
  )
}
