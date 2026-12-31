import { Tabs } from '@uilim/navigation/expo-router'
import type { ReactNode } from 'react'
import { TabsFrame } from '../../ui/tabs-frame'

const labels = { index: 'Start', list: 'List', search: 'Search' }

function Frame({ children }: { children: ReactNode }) {
  return <TabsFrame labels={labels}>{children}</TabsFrame>
}

export default function Layout() {
  return (
    <Tabs layout={Frame}>
      <Tabs.Screen name='index' />
      <Tabs.Screen name='list' />
      <Tabs.Screen name='search' />
    </Tabs>
  )
}
