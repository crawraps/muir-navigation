import { useTabs } from '@uilim/navigation'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export type TabsFrameProps = {
  /** The text of each tab in the bar, by the name of its route. */
  labels: Record<string, string>
  children: ReactNode
}

/** A bar below the tab on a narrow window, and beside it on a wide one. */
export function TabsFrame({ labels, children }: TabsFrameProps) {
  const { tabs, active, select } = useTabs()
  const isWide = useWindowDimensions().width >= 600
  const { top, bottom } = useSafeAreaInsets()

  return (
    <View style={isWide ? styles.wide : styles.narrow}>
      <View style={styles.content}>{children}</View>
      <View accessibilityRole='tablist' style={[isWide ? styles.rail : styles.bar, isWide ? { paddingTop: top + 24 } : { paddingBottom: bottom }]}>
        {tabs.map(({ name }) => (
          <Pressable
            accessibilityRole='tab'
            accessibilityState={{ selected: name === active }}
            key={name}
            onPress={() => select(name)}
            style={[styles.tab, !isWide && styles.fill]}
          >
            <Text style={name === active && styles.active}>{labels[name]}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  narrow: { flex: 1 },
  wide: { flex: 1, flexDirection: 'row-reverse' },
  content: { flex: 1, overflow: 'hidden', backgroundColor: '#ffffff' },
  bar: { flexDirection: 'row', backgroundColor: '#f3edf7' },
  rail: { width: 96, backgroundColor: '#f3edf7' },
  tab: { minHeight: 64, alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1 },
  active: { fontWeight: '700' },
})
