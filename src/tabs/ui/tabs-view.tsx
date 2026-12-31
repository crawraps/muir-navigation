import { type ComponentType, type ReactNode, use, useId, useLayoutEffect, useMemo } from 'react'
import { StyleSheet } from 'react-native'
import { ScreenContainer } from 'react-native-screens'
import { useBackController } from '../../back'
import { type MotionOverrides, type MotionStrength, mergeMotion, useMotionLevel } from '../../motion'
import { StackScopeContext } from '../../shared/scope'
import { TabsContext } from '../model/tabs-context'
import type { TabRoute, TabsState } from '../model/types'
import { useTabSwitch } from '../model/use-tab-switch'
import { TabCard } from './tab-card'

export type TabsViewProps = {
  /** The visited tabs, in the order of the bar. */
  routes: readonly TabRoute[]
  /** The key of the active tab. */
  activeKey: string
  tabs: TabsState
  canGoBack: boolean
  back(): void
  layout: ComponentType<{ children: ReactNode }>
  motion?: MotionOverrides
  motionStrength?: MotionStrength
}

/** Draws the active tab in a layout. It knows nothing of the router. */
export function TabsView({ routes, activeKey, tabs, canGoBack, back, layout: Layout, motion: overrides, motionStrength = 'system' }: TabsViewProps) {
  const motion = useMemo(() => mergeMotion(overrides), [overrides])
  const level = useMotionLevel(motionStrength)
  const order = routes.map(route => route.key)
  const transition = useTabSwitch(activeKey, order, motion, level)

  const controller = useBackController()
  const { layer, depth, active } = use(StackScopeContext)
  const id = useId()
  useLayoutEffect(() => () => controller?.remove(id), [controller, id])
  // Again after every render, so that back always sees the tabs as they are
  useLayoutEffect(() => {
    controller?.update(id, { layer, depth, active, canGoBack, back, preview: () => null })
  })

  return (
    <TabsContext value={tabs}>
      <Layout>
        <ScreenContainer style={styles.fill}>
          {routes.map(({ key, render }) => {
            const isCurrent = key === activeKey
            const place = key === transition?.from ? 'from' : key === transition?.to ? 'to' : null
            return (
              <TabCard current={isCurrent} key={key} level={level} motion={motion} place={place ?? 'to'} transition={place && transition}>
                <StackScopeContext value={{ layer, depth: depth + 1, active: active && isCurrent }}>{render()}</StackScopeContext>
              </TabCard>
            )
          })}
        </ScreenContainer>
      </Layout>
    </TabsContext>
  )
}

const styles = StyleSheet.create({ fill: { flex: 1 } })
