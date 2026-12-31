import { BackProvider } from '@uilim/navigation'
import { Stack } from '@uilim/navigation/expo-router'
import type { ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

/** Screens draw their own background; without one the covered screen shows through. */
function Page({ children }: { children: ReactNode }) {
  return <SafeAreaView style={styles.page}>{children}</SafeAreaView>
}

export default function Layout() {
  return (
    <BackProvider>
      <Stack screenLayout={Page} />
    </BackProvider>
  )
}

const styles = StyleSheet.create({ page: { flex: 1, gap: 12, padding: 24, backgroundColor: '#ffffff' } })
