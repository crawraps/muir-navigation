import { ScreenRemovalPreventionSetterContext } from 'expo-router/build/global-state/removalPrevention'
import { NavigationFocusedRouteStateContext } from 'expo-router/build/react-navigation/core/NavigationFocusedRouteStateContext'
import { NavigationHelpersContext } from 'expo-router/build/react-navigation/core/NavigationHelpersContext'
import { FocusedRouteKeyContext, IsFocusedContext } from 'expo-router/build/react-navigation/core/useIsFocused'
import { NavigatorStateContext } from 'expo-router/build/react-navigation/core/useNavigationState'
import { type Context, createElement, type ReactNode, use } from 'react'

type RouterContext = { name: string; file: string; context: Context<unknown> | undefined }

const core = 'react-navigation/core'

/** What a navigator tells its screens through the tree. All of it is private to Expo Router, so nothing else may import it. */
export const ROUTER_CONTEXTS: readonly RouterContext[] = [
  { name: 'IsFocusedContext', file: `${core}/useIsFocused`, context: IsFocusedContext },
  { name: 'FocusedRouteKeyContext', file: `${core}/useIsFocused`, context: FocusedRouteKeyContext },
  { name: 'NavigatorStateContext', file: `${core}/useNavigationState`, context: NavigatorStateContext },
  { name: 'NavigationHelpersContext', file: `${core}/NavigationHelpersContext`, context: NavigationHelpersContext },
  {
    name: 'NavigationFocusedRouteStateContext',
    file: `${core}/NavigationFocusedRouteStateContext`,
    context: NavigationFocusedRouteStateContext,
  },
  { name: 'ScreenRemovalPreventionSetterContext', file: 'global-state/removalPrevention', context: ScreenRemovalPreventionSetterContext },
] as RouterContext[]

/**
 * Reads the router's contexts here, and returns a function that gives them to an element drawn elsewhere in the tree.
 * Without them a screen in the layout of the tabs would take itself for a part of the active tab.
 */
export function useRouterContexts(): (element: ReactNode) => ReactNode {
  const values = ROUTER_CONTEXTS.map(({ name, file, context }) => {
    if (!context) throw new Error(`Expo Router has moved ${name}, which was in expo-router/build/${file}.`)
    return { context, value: use(context) }
  })
  return element => values.reduceRight((children, { context, value }) => createElement(context, { value }, children), element)
}
