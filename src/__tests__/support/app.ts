import { jest } from '@jest/globals'
import { act, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { getAnimatedStyle } from 'react-native-reanimated'
import { finger } from './native-back'

type Instance = NonNullable<ReturnType<typeof screen.queryByText>>
type Style = { opacity: number; transform?: Array<Record<string, number>> }

export const push = (href: string) => act(async () => router.push(href))
export const wait = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms)
  })
export const settle = () => wait(1000)
/** Moves the finger and draws a frame. */
export async function drag(progress: number, y?: number) {
  await finger.move(progress, y)
  await wait(17)
}
/** Covered screens are hidden from screen readers, and so from plain queries. */
export const find = (text: string | RegExp) => screen.queryByText(text, { includeHiddenElements: true })
export const isReachable = (text: string | RegExp) => screen.queryByText(text) !== null

/** The look of the screen a text is on. */
export function lookOf(text: string | RegExp) {
  let instance: Instance | null = find(text)
  while (instance && !('jestAnimatedStyle' in instance.props)) instance = instance.parent
  if (!instance) throw new Error(`No screen shows ${text}`)
  // Typed for the web, where it does nothing
  const { opacity, transform = [] } = (getAnimatedStyle as unknown as (component: Instance) => Style)(instance)
  const { translateX, translateY, scale } = Object.assign({}, ...transform) as Record<string, number>
  return { x: translateX, y: translateY, scale, opacity }
}

export const rest = { x: 0, y: 0, scale: 1, opacity: 1 }
