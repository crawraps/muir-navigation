import { ModalOutlet } from '@uilim/navigation'
import { Tabs } from '@uilim/navigation/expo-router'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { Sheet } from '../../../ui/sheet'
import { TabsFrame } from '../../../ui/tabs-frame'

const labels = { index: 'Start', other: 'Other' }

/** The outlet comes last, so that sheets cover the bar too. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <View style={styles.fill}>
      <TabsFrame labels={labels}>{children}</TabsFrame>
      <ModalOutlet frame={Sheet} />
    </View>
  )
}

export default function Layout() {
  return (
    <Tabs layout={Frame}>
      <Tabs.Screen name='index' />
      <Tabs.Screen name='other' />
    </Tabs>
  )
}

const styles = StyleSheet.create({ fill: { flex: 1 } })
