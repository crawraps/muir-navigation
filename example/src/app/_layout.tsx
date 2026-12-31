import { BackProvider, useExitGuard } from '@uilim/navigation'
import { Stack } from '@uilim/navigation/expo-router'
import { Alert } from 'react-native'
import { openSheets } from '../model/open-sheets'
import { asksBeforeExit } from '../model/settings'

const targets = [openSheets]

function ExitGuard() {
  useExitGuard(leave => {
    Alert.alert('Leave the app?', undefined, [{ text: 'Stay' }, { text: 'Leave', onPress: leave }])
  })
  return null
}

export default function Layout() {
  return (
    <BackProvider targets={targets}>
      {asksBeforeExit.use() && <ExitGuard />}
      <Stack />
    </BackProvider>
  )
}
