import { createBaseStackProps, createStandardRouterNavigator, type NavigatorContentProps, StackRouter } from 'expo-router'
import type { ComponentProps } from 'react'
import { type StackMotionProps, type StackOptions, StackView } from '../stack'
import { useRouterContexts } from './lib/router-contexts'

type RouterProps = Pick<ReturnType<typeof createBaseStackProps>, 'isRemovalPrevented' | 'pop'>
type ContentProps = NavigatorContentProps<StackOptions, Record<string, never>, StackMotionProps, RouterProps>

function StackContent({ state, descriptors, pop, isRemovalPrevented, motion, motionStrength }: ContentProps) {
  const carry = useRouterContexts()
  // Preloaded screens come after the visible one
  const routes = state.routes.slice(0, state.index + 1).flatMap(({ key }) => {
    const descriptor = descriptors[key]
    return descriptor ? [{ key, options: descriptor.options, render: descriptor.render }] : []
  })
  return <StackView carry={carry} isGuarded={isRemovalPrevented} motion={motion} motionStrength={motionStrength} pop={(key, count = 1) => pop(count, key)} routes={routes} />
}

/** A stack layout whose screens follow the finger when going back. */
export const Stack = createStandardRouterNavigator(StackContent, StackRouter, { createProps: createBaseStackProps })

export type StackProps = ComponentProps<typeof Stack>
