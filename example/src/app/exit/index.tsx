import { router } from 'expo-router'
import { asksBeforeExit } from '../../model/settings'
import { Page } from '../../ui/page'
import { Row } from '../../ui/row'

export default function Exit() {
  const isOn = asksBeforeExit.use()
  return (
    <Page hint='Turn it on, return to the list and go back once more. Only Android leaves an app with back.' title='Exit guard'>
      <Row label={isOn ? 'On' : 'Off'} onPress={() => asksBeforeExit.set(!isOn)} selected={isOn} />
      <Row label='Return to the list' onPress={() => router.back()} />
    </Page>
  )
}
