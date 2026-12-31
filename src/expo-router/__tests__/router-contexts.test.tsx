import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act } from '@testing-library/react-native'
import { useFocusEffect, useGlobalSearchParams, useIsFocused, useLocalSearchParams, usePathname, usePreventRemove } from 'expo-router'
import { useRoutesWithRemovalPrevented } from 'expo-router/build/global-state/removalPrevention'
import { useCallback } from 'react'
import { Text } from 'react-native'
import { find, push, settle } from '../../__tests__/support/app'
import { frames, isIn, showModalApp } from '../../__tests__/support/modal-app'
import { ROUTER_CONTEXTS } from '../lib/router-contexts'

jest.mock('../../NativeBackGesture', () => ({
  __esModule: true,
  get default() {
    return (require('../../__tests__/support/native-back') as { nativeBack: unknown }).nativeBack
  },
}))

// Without this it replaces Reanimated, and these tests are about how things move
jest.mock('expo-router/build/testing-library/mocks.js', () => ({}))

const onFocus = jest.fn<(name: string) => void>()
const onPrevented = jest.fn()

function Probe({ name }: { name: string }) {
  const { id } = useLocalSearchParams()
  const global = useGlobalSearchParams()
  const path = usePathname()
  const isFocused = useIsFocused()
  useFocusEffect(useCallback(() => onFocus(name), [name]))
  return <Text>{[name, id, global.id, path, isFocused].join(' ')}</Text>
}

let guardedKeys: string[]

function Guarded() {
  usePreventRemove(true, onPrevented)
  guardedKeys = [...useRoutesWithRemovalPrevented()]
  return <Text>guarded</Text>
}

const show = () =>
  showModalApp({
    routes: {
      'item/[id]': () => <Probe name='item' />,
      'wizard/two': () => <Probe name='step two' />,
      guarded: Guarded,
    },
  })

beforeEach(() => {
  onFocus.mockClear()
  onPrevented.mockClear()
})

it.each(ROUTER_CONTEXTS)('finds $name in the router', ({ context }) => {
  expect(context).toHaveProperty('Provider')
})

describe('a modal drawn in the tabs', () => {
  it('is on its own route, and has the focus', async () => {
    await show()
    await push('/item/7')
    expect(isIn('tabs', 'item 7 7 /item/7 true')).toBe(true)
    expect(onFocus).toHaveBeenCalledWith('item')
  })

  it('gives the focus to a screen of its own stack', async () => {
    await show()
    await push('/wizard')
    await push('/wizard/two')
    await settle()
    expect(isIn('tabs', 'step two   /wizard/two true')).toBe(true)
    expect(onFocus).toHaveBeenCalledWith('step two')
  })

  it('is guarded in the outlet of the page as well', async () => {
    await show()
    await push('/about')
    await settle()
    await push('/guarded')
    expect(frames.page?.dismissible).toBe(false)
    await push('/item/1')
    expect(find('guarded')).not.toBeNull()
  })

  it('leaves the tabs free to go', async () => {
    await show()
    await push('/guarded')
    expect(guardedKeys).toContainEqual(expect.stringMatching(/^guarded/))
    expect(guardedKeys).not.toContainEqual(expect.stringMatching(/tabs/))
    expect(frames.tabs?.dismissible).toBe(false)
    await act(async () => frames.tabs?.onDismiss())
    expect(frames.tabs?.open).toBe(true)
    expect(onPrevented).not.toHaveBeenCalled()
  })
})
