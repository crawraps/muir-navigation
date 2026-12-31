import { router } from 'expo-router'
import { Page } from '../../../ui/page'
import { Row } from '../../../ui/row'

export default function Result() {
  return (
    <Page hint='Visit another tab and return: this is still open. Press Search again to go to its start.' title='Result'>
      <Row label='Open another' onPress={() => router.push('/tabs/search/result')} />
    </Page>
  )
}
