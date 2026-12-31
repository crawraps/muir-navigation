import { router } from 'expo-router'
import { Page } from '../../../ui/page'
import { Row } from '../../../ui/row'

export default function StepOne() {
  return (
    <Page hint='Back closes the sheet from here.' inSheet title='Step one'>
      <Row label='Next' onPress={() => router.push('/modals/steps/two')} />
    </Page>
  )
}
