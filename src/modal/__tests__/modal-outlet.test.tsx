import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Text } from 'react-native'
import { find, isReachable, lookOf, push, settle, wait } from '../../__tests__/support/app'
import { closed, frames, isIn, type ModalAppOptions, selectTab, showModalApp, showTabsOutlet } from '../../__tests__/support/modal-app'
import { isListening, pressBack } from '../../__tests__/support/native-back'

jest.mock('../../NativeBackGesture', () => ({
  __esModule: true,
  get default() {
    return (require('../../__tests__/support/native-back') as { nativeBack: unknown }).nativeBack
  },
}))

// Without this it replaces Reanimated, and these tests are about how things move
jest.mock('expo-router/build/testing-library/mocks.js', () => ({}))

const onMount = jest.fn()

function Item() {
  const [count, setCount] = useState(0)
  useEffect(() => {
    onMount()
  }, [])
  return <Text onPress={() => setCount(count + 1)}>{`item ${count}`}</Text>
}

let app: Awaited<ReturnType<typeof showModalApp>>
const show = async (options: ModalAppOptions = {}) => {
  app = await showModalApp({ ...options, routes: { 'item/[id]': Item } })
}
const back = () => act(async () => router.back())

beforeEach(() => {
  onMount.mockClear()
})

describe('where a modal is drawn', () => {
  it('is the outlet of the tabs, over the tab', async () => {
    await show()
    await push('/item/1')
    expect(isIn('tabs', /item/)).toBe(true)
    expect(frames.page).toBeNull()
    expect(isReachable('home')).toBe(true)
    expect(frames.tabs?.open).toBe(true)
  })

  it('is the outlet of the page over a screen outside the tabs', async () => {
    await show()
    await push('/about')
    await settle()
    await push('/item/1')
    expect(isIn('page', /item/)).toBe(true)
    expect(frames.tabs).toBeNull()
    expect(isReachable('about')).toBe(true)
  })

  it('is the stack when there is no outlet', async () => {
    await show({ outlets: 'none' })
    await push('/item/1')
    await settle()
    expect(isReachable(/item/)).toBe(true)
    expect(isReachable('home')).toBe(false)
    expect(onMount).toHaveBeenCalledTimes(1)
  })

  it('is the stack without a BackProvider', async () => {
    await show({ backProvider: false })
    await push('/item/1')
    await settle()
    expect(frames.mounts).toBe(0)
    expect(isReachable(/item/)).toBe(true)
  })

  it.each(['both', 'page'] as const)('is one place only, from a link too (%s)', async outlets => {
    await show({ initialUrl: '/item/7', outlets })
    expect(isIn(outlets === 'both' ? 'tabs' : 'page', /item/)).toBe(true)
    expect(isReachable('home')).toBe(true)
    expect(onMount).toHaveBeenCalledTimes(1)
  })

  it('is the stack for a link with nothing under it', async () => {
    await show({ initialUrl: '/item/7', anchor: false })
    expect(frames.mounts).toBe(0)
    expect(isReachable(/item/)).toBe(true)
  })

  it('is another outlet once its own goes', async () => {
    await show()
    await push('/item/1')
    await act(async () => showTabsOutlet(false))
    expect(frames.tabs).toBeNull()
    expect(isIn('page', /item/)).toBe(true)
  })
})

describe('closing', () => {
  it('keeps what the modal showed until its frame has closed', async () => {
    await show()
    await push('/item/1')
    await fireEvent.press(screen.getByText('item 0'))
    await back()
    expect(app.getPathname()).toBe('/')
    expect(frames.tabs?.open).toBe(false)
    expect(isIn('tabs', 'item 1')).toBe(true)
    await closed('tabs')
    expect(frames.tabs).toBeNull()
    expect(find(/item/)).toBeNull()
  })

  it('opens again in the same frame while it closes', async () => {
    await show()
    await push('/item/1')
    await back()
    const late = frames.tabs?.onClosed
    await push('/other')
    expect(frames.tabs?.open).toBe(true)
    await act(async () => late?.())
    expect(isIn('tabs', 'other')).toBe(true)
    expect(frames.mounts).toBe(1)
  })

  it('takes every modal along when it is dismissed', async () => {
    await show()
    await push('/item/1')
    await push('/other')
    await act(async () => frames.tabs?.onDismiss())
    expect(app.getPathname()).toBe('/')
    expect(frames.tabs?.open).toBe(false)
    expect(isIn('tabs', 'other')).toBe(true)
  })
})

describe('several modals', () => {
  it('share a frame, and a covered one keeps its state', async () => {
    await show()
    await push('/item/1')
    await fireEvent.press(screen.getByText('item 0'))
    await push('/other')
    await settle()
    expect(isReachable('other')).toBe(true)
    expect(isReachable(/item/)).toBe(false)
    await back()
    await settle()
    expect(isReachable('item 1')).toBe(true)
    expect(find('other')).toBeNull()
    expect(frames.mounts).toBe(1)
  })

  it('fade in, but for the first, which its frame brings in', async () => {
    await show()
    await push('/item/1')
    expect(lookOf(/item/).opacity).toBe(1)
    await push('/other')
    await wait(50)
    expect(lookOf('other').opacity).toBeGreaterThan(0)
    expect(lookOf('other').opacity).toBeLessThan(1)
    await settle()
    expect(lookOf('other').opacity).toBe(1)
  })

  it('let go of a covered one that is not kept', async () => {
    await show()
    await push('/loose')
    await push('/other')
    expect(find('loose')).toBeNull()
    await back()
    expect(isReachable('loose')).toBe(true)
  })

  it('open a plain screen in the frame as well', async () => {
    await show()
    await push('/item/1')
    await push('/about')
    expect(isIn('tabs', 'about')).toBe(true)
  })
})

describe('a modal of a stack inside the tabs', () => {
  async function openFilter(options: ModalAppOptions = {}) {
    await show(options)
    await push('/search')
    await settle()
    await push('/search/filter')
    await settle()
  }

  it.each(['both', 'page'] as const)('closes while another tab is open, and opens again with its own (%s)', async outlets => {
    const name = outlets === 'both' ? 'tabs' : 'page'
    await openFilter({ outlets })
    expect(isIn(name, 'filter')).toBe(true)
    await selectTab('index')
    await settle()
    expect(frames[name]?.open).toBe(false)
    await closed(name)
    await selectTab('search')
    await settle()
    expect(app.getPathname()).toBe('/search/filter')
    expect(frames[name]?.open).toBe(true)
    expect(isIn(name, 'filter')).toBe(true)
  })

  it.each(['both', 'page'] as const)('leaves a screen that covers its stack alone (%s)', async outlets => {
    const name = outlets === 'both' ? 'tabs' : 'page'
    await openFilter({ outlets })
    await push('/about')
    await settle()
    expect(frames[name]?.open).toBe(false)
    await pressBack()
    await settle()
    expect(app.getPathname()).toBe('/search/filter')
    expect(frames[name]?.open).toBe(true)
  })

  it('stays a card, with its state, when there is no outlet', async () => {
    const renderFilter = () => <Item />
    app = await showModalApp({ outlets: 'none', routes: { '(tabs)/search/filter': renderFilter } })
    await push('/search')
    await push('/search/filter')
    await settle()
    await fireEvent.press(screen.getByText('item 0'))
    await selectTab('index')
    await settle()
    expect(find('item 1')).not.toBeNull()
    await selectTab('search')
    await settle()
    expect(isReachable('item 1')).toBe(true)
  })
})

it('closes along with the modal its stack is in', async () => {
  await show({ outlets: 'page' })
  await push('/wizard')
  await push('/wizard/help')
  await settle()
  expect(isReachable('help')).toBe(true)
  await act(async () => router.dismissTo('/'))
  expect(frames.page?.open).toBe(false)
  expect(isListening()).toBe(false)
})

it('works in strict mode', async () => {
  await show({ strict: true })
  await push('/item/1')
  expect(isIn('tabs', /item/)).toBe(true)
  await pressBack()
  expect(frames.tabs?.open).toBe(false)
  await closed('tabs')
  await push('/other')
  expect(isIn('tabs', 'other')).toBe(true)
})
