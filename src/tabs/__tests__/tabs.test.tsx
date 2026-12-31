import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { usePreventRemove, useScrollToTop } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'
import { type ReactNode, useRef, useState } from 'react'
import { I18nManager, Text, View } from 'react-native'
import { type TabsState, useTabs } from '../..'
import { find, isReachable, lookOf, push, rest, settle, wait } from '../../__tests__/support/app'
import { finger, isListening, nativeBack, pressBack } from '../../__tests__/support/native-back'
import { BackProvider } from '../../back'
import { Stack, Tabs, type TabsProps } from '../../expo-router'

jest.mock('../../NativeBackGesture', () => ({
  __esModule: true,
  get default() {
    return (require('../../__tests__/support/native-back') as { nativeBack: unknown }).nativeBack
  },
}))

// Without this it replaces Reanimated, and these tests are about how things move
jest.mock('expo-router/build/testing-library/mocks.js', () => ({}))

function Home() {
  const [count, setCount] = useState(0)
  return <Text onPress={() => setCount(count + 1)}>{`home ${count}`}</Text>
}

const onPrevented = jest.fn()

function Guarded() {
  usePreventRemove(true, onPrevented)
  return <Text>guarded</Text>
}

const scrollToTop = jest.fn()

function Search() {
  const list = useRef({ scrollToTop })
  useScrollToTop(list as never)
  return <Text>search</Text>
}

let tabs: TabsState
const layoutProps = jest.fn()

function Layout(props: { children: ReactNode }) {
  layoutProps(Object.keys(props))
  tabs = useTabs()
  return <View>{props.children}</View>
}

let app: Awaited<ReturnType<typeof renderRouter>>

async function show(props: Partial<TabsProps> = {}, initialUrl = '/') {
  app = await renderRouter(
    {
      _layout: () => (
        <BackProvider>
          <Stack />
        </BackProvider>
      ),
      about: () => <Text>about</Text>,
      '(tabs)/_layout': () => (
        <Tabs layout={Layout} {...props}>
          <Tabs.Screen name='index' />
          <Tabs.Screen name='search' />
          <Tabs.Screen name='settings' />
        </Tabs>
      ),
      '(tabs)/index': Home,
      '(tabs)/settings': () => <Text>settings</Text>,
      '(tabs)/search/_layout': () => <Stack />,
      '(tabs)/search/index': Search,
      '(tabs)/search/one': () => <Text>one</Text>,
      '(tabs)/search/two': () => <Text>two</Text>,
      '(tabs)/search/guarded': Guarded,
    },
    { initialUrl },
  )
}

const select = (name: string) => act(async () => tabs.select(name))

async function open(...hrefs: string[]) {
  for (const href of hrefs) {
    await push(href)
    await settle()
  }
}

beforeEach(() => {
  for (const mock of [onPrevented, scrollToTop, layoutProps]) mock.mockClear()
  nativeBack.setEnabled.mockClear()
})

describe('the layout', () => {
  it('is given only the content', async () => {
    await show()
    expect(layoutProps).toHaveBeenCalledWith(['children'])
  })

  it('finds every route in its declared order, visited or not', async () => {
    await show()
    expect(tabs.tabs.map(tab => tab.name)).toEqual(['index', 'search', 'settings'])
    expect(tabs.active).toBe('index')
    await select('settings')
    expect(tabs.active).toBe('settings')
  })

  it('may not use the tabs outside of them', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    await expect(async () => renderRouter({ index: () => <Text>{useTabs().active}</Text> })).rejects.toThrow('Tabs')
    jest.mocked(console.error).mockRestore()
  })
})

describe('switching', () => {
  it('mounts a tab on its first visit', async () => {
    await show()
    expect(find('settings')).toBeNull()
    await select('settings')
    await settle()
    expect(isReachable('settings')).toBe(true)
    expect(isReachable(/home/)).toBe(false)
  })

  it('keeps the state of a hidden tab', async () => {
    await show()
    await fireEvent.press(screen.getByText('home 0'))
    await select('settings')
    await settle()
    expect(find('home 1')).not.toBeNull()
    await select('index')
    await settle()
    expect(isReachable('home 1')).toBe(true)
    expect(lookOf('home 1')).toEqual(rest)
  })

  it('moves both tabs away from the new one', async () => {
    await show()
    await select('settings')
    await wait(17)
    expect(lookOf('settings').x).toBeGreaterThan(0)
    expect(lookOf('home 0').x).toBeLessThan(0)
    await settle()
    await select('index')
    await wait(17)
    expect(lookOf('home 0').x).toBeLessThan(0)
  })

  describe('right to left', () => {
    const { isRTL } = I18nManager
    beforeEach(() => {
      I18nManager.isRTL = true
    })
    afterEach(() => {
      I18nManager.isRTL = isRTL
    })

    it('mirrors', async () => {
      await show()
      await select('settings')
      await wait(17)
      expect(lookOf('settings').x).toBeLessThan(0)
    })
  })

  it('ends on the last tab pressed', async () => {
    await show()
    await select('settings')
    await wait(20)
    await select('index')
    await wait(20)
    await select('settings')
    await settle()
    await wait(17)
    expect(isReachable('settings')).toBe(true)
    expect(isReachable(/home/)).toBe(false)
    expect(lookOf('settings')).toEqual(rest)
    expect(lookOf(/home/)).toEqual(rest)
  })

  it('crossfades when motion is reduced', async () => {
    await show({ motionStrength: 'reduced' })
    await select('settings')
    await wait(50)
    const look = lookOf('settings')
    expect(look.x).toBe(0)
    expect(look.opacity).toBeGreaterThan(0)
    expect(look.opacity).toBeLessThan(1)
    expect(lookOf(/home/).opacity).toBeCloseTo(1 - look.opacity, 5)
  })

  it('changes at once without motion', async () => {
    await show({ motionStrength: 'none' })
    await select('settings')
    expect(lookOf('settings')).toEqual(rest)
    expect(isReachable('settings')).toBe(true)
  })
})

describe('pressing the active tab', () => {
  it('returns to its first screen', async () => {
    await show()
    await open('/search', '/search/one', '/search/two')
    await select('search')
    await settle()
    expect(app.getPathname()).toBe('/search')
    expect(isReachable('search')).toBe(true)
    expect(find('two')).toBeNull()
  })

  it('asks a guarded screen first', async () => {
    await show()
    await open('/search', '/search/guarded')
    await select('search')
    await settle()
    expect(onPrevented).toHaveBeenCalledTimes(1)
    expect(isReachable('guarded')).toBe(true)
  })

  it('tells its first screen, which may scroll up', async () => {
    await show()
    await open('/search')
    await select('search')
    await settle()
    expect(scrollToTop).toHaveBeenCalledTimes(1)
    await select('settings')
    await settle()
    expect(scrollToTop).toHaveBeenCalledTimes(1)
  })
})

describe('back', () => {
  it('goes to the first tab, then is not taken', async () => {
    await show()
    expect(isListening()).toBe(false)
    await select('settings')
    await settle()
    expect(isListening()).toBe(true)
    await pressBack()
    await settle()
    expect(tabs.active).toBe('index')
    expect(isListening()).toBe(false)
  })

  it('goes to the first tab from a link to another', async () => {
    await show({}, '/settings')
    await pressBack()
    await settle()
    expect(tabs.active).toBe('index')
  })

  it('stays with backBehavior none', async () => {
    await show({ backBehavior: 'none' })
    await select('settings')
    expect(isListening()).toBe(false)
  })

  it('goes back inside the tab first', async () => {
    await show()
    await open('/search', '/search/one')
    await pressBack()
    await settle()
    expect(app.getPathname()).toBe('/search')
    await pressBack()
    await settle()
    expect(tabs.active).toBe('index')
  })

  it('leaves the screens of a hidden tab alone', async () => {
    await show()
    await open('/search', '/search/one')
    await select('index')
    await settle()
    expect(isListening()).toBe(false)
  })

  it('leaves the tabs alone under another screen', async () => {
    await show()
    await open('/settings', '/about')
    await finger.start()
    await finger.finish()
    await settle()
    expect(app.getPathname()).toBe('/settings')
  })
})
