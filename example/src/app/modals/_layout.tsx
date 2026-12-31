import { Stack } from '@uilim/navigation/expo-router'

/** Puts the tabs under a link straight to a modal. */
export const unstable_settings = { anchor: '(tabs)' }

export default function Layout() {
  return (
    <Stack>
      <Stack.Screen name='(tabs)' />
      <Stack.Screen name='note' options={{ presentation: 'modal' }} />
      <Stack.Screen name='steps' options={{ presentation: 'modal' }} />
      <Stack.Screen name='guarded' options={{ presentation: 'modal' }} />
    </Stack>
  )
}
