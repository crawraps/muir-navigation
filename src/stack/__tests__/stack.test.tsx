import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { router, usePreventRemove } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'
import { useState } from 'react'
import { Text } from 'react-native'
import { getAnimatedStyle } from 'react-native-reanimated'
import { finger, isListening, nativeBack, pressBack } from '../../__tests__/support/native-back'
import { BackProvider } from '../../back'
import { Stack, type StackProps } from '../../expo-router'

jest.mock('../../NativeBackGesture', () => ({
  __esModule: true,
  get default() {
    return (require('../../__tests__/support/native-back') as { nativeBack: unknown }).nativeBack
  },
}))

// Without this it replaces Reanimated, and these tests are about how things move
jest.mock('expo-router/build/testing-library/mocks.js', () => ({}))

type Instance = NonNullable<ReturnType<typeof screen.queryByText>>
type Style = { opacity: number; transform: Array<Record<string, number>> }

function First() {
  const [count, setCount] = useState(0)
  return <Text onPress={() => setCount(count + 1)}>{`first ${count}`}</Text>
}

const onPrevented = jest.fn()

function Guarded() {
  usePreventRemove(true, onPrevented)
  return <Text>guarded</Text>
}

function Form() {
  const [isChanged, setChanged] = useState(false)
  usePreventRemove(isChanged, onPrevented)
  return <Text onPress={() => setChanged(true)}>form</Text>
}

let app: Awaited<ReturnType<typeof renderRouter>>

async function show(props: Omit<StackProps, 'children'> = {}) {
  app = await renderRouter({
    _layout: () => (
      <BackProvider>
        <Stack {...props} />
      </BackProvider>
    ),
    index: First,
    second: () => <Text>second</Text>,
    third: () => <Text>third</Text>,
    guarded: Guarded,
    form: Form,
    'nested/_layout': () => <Stack />,
    'nested/index': () => <Text>outer nested</Text>,
    'nested/inner': () => <Text>inner nested</Text>,
  })
}

const push = (href: string) => act(async () => router.push(href))
const wait = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms)
  })
const settle = () => wait(1000)
/** Moves the finger and draws a frame. */
async function drag(progress: number, y?: number) {
  await finger.move(progress, y)
  await wait(17)
}
/** Covered screens are hidden from screen readers, and so from plain queries. */
const find = (text: string | RegExp) => screen.queryByText(text, { includeHiddenElements: true })
const isReachable = (text: string | RegExp) => screen.queryByText(text) !== null

/** The look of the screen a text is on. */
function lookOf(text: string | RegExp) {
  let instance: Instance | null = find(text)
  while (instance && !('jestAnimatedStyle' in instance.props)) instance = instance.parent
  if (!instance) throw new Error(`No screen shows ${text}`)
  // Typed for the web, where it does nothing
  const { opacity, transform } = (getAnimatedStyle as unknown as (component: Instance) => Style)(instance)
  const { translateX, translateY, scale } = Object.assign({}, ...transform) as Record<string, number>
  return { x: translateX, y: translateY, scale, opacity }
}

const rest = { x: 0, y: 0, scale: 1, opacity: 1 }

beforeEach(() => {
  onPrevented.mockClear()
  nativeBack.setEnabled.mockClear()
})

describe('push and pop', () => {
  it('slides a screen in and keeps the covered one with its state', async () => {
    await show()
    await fireEvent.press(screen.getByText('first 0'))
    await push('/second')
    expect(lookOf('second').opacity).toBeLessThan(1)
    await settle()
    expect(lookOf('second')).toEqual(rest)
    expect(isReachable('second')).toBe(true)
    expect(isReachable('first 1')).toBe(false)

    await pressBack()
    await settle()
    expect(isReachable('first 1')).toBe(true)
    expect(lookOf('first 1')).toEqual(rest)
  })

  it('draws a popped screen until its animation ends', async () => {
    await show()
    await push('/second')
    await settle()
    await pressBack()
    await wait(60)
    expect(find('second')).not.toBeNull()
    expect(isReachable('second')).toBe(false)
    expect(isReachable(/first/)).toBe(true)
    await settle()
    expect(find('second')).toBeNull()
  })

  it('finishes a pop at once when a screen is pushed during it', async () => {
    await show()
    await push('/second')
    await settle()
    await pressBack()
    await wait(60)
    await push('/third')
    expect(find('second')).toBeNull()
    expect(find('third')).not.toBeNull()
    await settle()
    expect(lookOf('third')).toEqual(rest)
    await pressBack()
    await settle()
    expect(isReachable(/first/)).toBe(true)
  })

  it('changes at once without motion', async () => {
    await show({ motionStrength: 'none' })
    await push('/second')
    expect(lookOf('second')).toEqual(rest)
    await pressBack()
    expect(find('second')).toBeNull()
  })

  it('goes back inside a nested stack first', async () => {
    await show()
    await push('/nested')
    await settle()
    await push('/nested/inner')
    await settle()
    await pressBack()
    await settle()
    expect(app.getPathname()).toBe('/nested')
    await pressBack()
    await settle()
    expect(app.getPathname()).toBe('/')
  })
})

describe('back gesture', () => {
  it('follows the finger, then goes back', async () => {
    await show()
    await push('/second')
    await settle()
    await finger.start({ y: 100 })
    await drag(1, 200)
    expect(lookOf('second')).toEqual({ x: 8, y: 10, scale: 0.9, opacity: 1 })
    expect(app.getPathname()).toBe('/second')
    await finger.finish()
    expect(app.getPathname()).toBe('/')
    await settle()
    expect(find('second')).toBeNull()
    expect(lookOf(/first/)).toEqual(rest)
  })

  it('returns to rest when cancelled', async () => {
    await show()
    await push('/second')
    await settle()
    await finger.start({ edge: 'right' })
    await drag(0.5)
    expect(lookOf('second').x).toBe(-4)
    await finger.cancel()
    await settle()
    expect(lookOf('second')).toEqual(rest)
    expect(app.getPathname()).toBe('/second')
    expect(isListening()).toBe(true)
  })

  it('starts over during an animation', async () => {
    await show()
    await push('/second')
    await wait(50)
    await finger.start()
    await drag(0.5)
    expect(lookOf('second').x).toBe(4)
    await finger.finish()
    await settle()
    expect(find('second')).toBeNull()
  })

  it('does not go back when the screen under the finger was replaced', async () => {
    await show()
    await push('/second')
    await settle()
    await finger.start()
    await push('/third')
    await drag(0.5)
    await finger.finish()
    await settle()
    expect(app.getPathname()).toBe('/third')
    expect(lookOf('third')).toEqual(rest)
  })

  it.each(['cancel', 'finish'] as const)('lets a screen go that the app closed under the finger, on %s', async end => {
    await show()
    await push('/second')
    await settle()
    await push('/third')
    await settle()
    await finger.start()
    await drag(0.5)
    await act(async () => router.back())
    await settle()
    expect(find('third')).toBeNull()
    await finger[end]()
    expect(find('third')).toBeNull()
    await settle()
    expect(app.getPathname()).toBe('/second')
    expect(lookOf('second')).toEqual(rest)
  })

  it('returns to rest when the screen became guarded under the finger', async () => {
    await show()
    await push('/form')
    await settle()
    await finger.start()
    await drag(0.5)
    await fireEvent.press(screen.getByText('form'))
    await finger.finish()
    expect(onPrevented).toHaveBeenCalledTimes(1)
    await wait(60)
    expect(lookOf('form').opacity).toBe(1)
    await settle()
    expect(app.getPathname()).toBe('/form')
    expect(lookOf('form')).toEqual(rest)
  })

  it('draws nothing on a guarded screen, whose callback back runs', async () => {
    await show()
    await push('/guarded')
    await settle()
    await finger.start()
    await drag(0.5)
    expect(lookOf('guarded')).toEqual(rest)
    expect(onPrevented).not.toHaveBeenCalled()
    await finger.finish()
    await settle()
    expect(onPrevented).toHaveBeenCalledTimes(1)
    expect(app.getPathname()).toBe('/guarded')
    expect(lookOf('guarded')).toEqual(rest)
  })

  it('goes back without a preview when motion is reduced', async () => {
    await show({ motionStrength: 'reduced' })
    await push('/second')
    await settle()
    await finger.start()
    await drag(0.5)
    expect(lookOf('second')).toEqual(rest)
    await finger.finish()
    await settle()
    expect(app.getPathname()).toBe('/')
  })

  it('previews a screen that lets go of its content while covered', async () => {
    await show({ screenOptions: { keep: false } })
    await push('/second')
    await settle()
    expect(find(/first/)).toBeNull()
    await finger.start()
    expect(find(/first/)).not.toBeNull()
  })
})

it('does not let go of back while the screens change under a gesture', async () => {
  await show()
  await push('/second')
  await settle()
  nativeBack.setEnabled.mockClear()
  await finger.start()
  await drag(0.5)
  await push('/third')
  await settle()
  expect(nativeBack.setEnabled).not.toHaveBeenCalled()
})

it('listens only when there is a screen to go back to', async () => {
  await show()
  expect(isListening()).toBe(false)
  await push('/second')
  expect(isListening()).toBe(true)
  await pressBack()
  expect(isListening()).toBe(false)
})
