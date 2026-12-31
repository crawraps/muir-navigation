import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export type PageProps = {
  title: string
  /** What to look for. */
  hint?: string
  /** Whether it is in a sheet, away from the top of the display. */
  inSheet?: boolean
  children?: ReactNode
}

/** Screens draw their own background; without one the covered screen shows through. */
export function Page({ title, hint, inSheet = false, children }: PageProps) {
  const { top, bottom } = useSafeAreaInsets()
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: 24 + (inSheet ? 0 : top), paddingBottom: 24 + bottom }]} style={styles.page}>
      <Text accessibilityRole='header' style={styles.title}>
        {title}
      </Text>
      {hint !== undefined && <Text style={styles.hint}>{hint}</Text>}
      {children}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#ffffff' },
  content: { gap: 12, paddingHorizontal: 24 },
  title: { fontSize: 24, fontWeight: '600' },
  hint: { fontSize: 14, color: '#49454f' },
})
