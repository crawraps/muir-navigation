import {
  createStandardRouterNavigator,
  type NavigationAction,
  type NavigatorContentProps,
  TabRouter,
  type TabRouterOptions,
  unstable_useReconcileTabHistory as useReconcileTabHistory,
} from 'expo-router'
import { type ComponentProps, type ComponentType, type ReactNode, useMemo } from 'react'
import type { MotionOverrides, MotionStrength } from '../motion'
import { TabsView } from '../tabs'

type OwnProps = {
  /** Draws what is around the active tab, such as a bar. It is given only the tab, as `children`; `useTabs` has the rest. */
  layout: ComponentType<{ children: ReactNode }>
  /** Changes to the default motion. Keep the object the same between renders. */
  motion?: MotionOverrides
  /** How much moves; `system`, the default, follows the device's setting. */
  motionStrength?: MotionStrength
}

type RouterProps = {
  routeNames: readonly string[]
  /** Whether back leads to another tab. */
  hasHistory: boolean
  /** Returns the stack directly in a tab to its first screen. */
  popToTop(key: string): void
}
type Events = { tabPress: { data: undefined; canPreventDefault: true } }
type InnerProps = Omit<OwnProps, 'layout'> & { frame: OwnProps['layout'] } & Pick<TabRouterOptions, 'backBehavior'>
type Options = Record<string, never>
type ContentProps = NavigatorContentProps<Options, Events, InnerProps, RouterProps>

function TabsContent({ state, descriptors, actions, emitter, routeNames, hasHistory, popToTop, frame, motion, motionStrength, backBehavior }: ContentProps) {
  // Without it a link to another tab has nowhere to go back to
  useReconcileTabHistory()

  const active = state.routes[state.index]
  const tabs = useMemo(() => routeNames.map(name => ({ name })), [routeNames])

  const select = (name: string) => {
    if (!active || name !== active.name) return actions.navigate(name)
    const { defaultPrevented } = emitter.emit({ type: 'tabPress', target: active.key, canPreventDefault: true })
    if (!defaultPrevented) popToTop(active.key)
  }

  if (!active) return null
  const routes = routeNames.flatMap(name => {
    const key = state.routes.find(route => route.name === name)?.key
    const descriptor = key === undefined ? undefined : descriptors[key]
    return key !== undefined && descriptor ? [{ key, render: descriptor.render }] : []
  })
  return (
    <TabsView
      activeKey={active.key}
      back={actions.back}
      canGoBack={hasHistory && backBehavior !== 'none'}
      layout={frame}
      motion={motion}
      motionStrength={motionStrength}
      routes={routes}
      tabs={{ tabs, active: active.name, select }}
    />
  )
}

const Navigator = createStandardRouterNavigator(TabsContent, TabRouter, {
  createProps: ({ state, dispatch }): RouterProps => ({
    routeNames: state.routeNames,
    hasHistory: (state.history?.length ?? 0) > 1,
    popToTop(key) {
      const target = state.routes.find(route => route.key === key)?.state?.key
      if (target !== undefined) dispatch({ type: 'POP_TO_TOP', target } satisfies NavigationAction)
    },
  }),
})

// The router takes a `layout` of its own, which is not a component
export type TabsProps = Omit<ComponentProps<typeof Navigator>, 'layout' | 'frame'> & OwnProps

function TabsNavigator({ layout, ...props }: TabsProps) {
  return <Navigator {...props} frame={layout} />
}

/** Tabs that keep their state and scroll position. What is around them is drawn by `layout`. */
export const Tabs = Object.assign(TabsNavigator, { Screen: Navigator.Screen, Protected: Navigator.Protected })
