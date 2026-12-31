import { Stack } from '@uilim/navigation/expo-router'

export default function Layout() {
  return (
    <Stack>
      <Stack.Screen name='still' options={{ gesture: false }} />
      <Stack.Screen name='forgetful' options={{ keep: false }} />
    </Stack>
  )
}
