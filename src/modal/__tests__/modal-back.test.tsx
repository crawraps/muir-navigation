import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act } from '@testing-library/react-native'
import { usePreventRemove } from 'expo-router'
import { Text } from 'react-native'
import { drag, isReachable, lookOf, push, rest, settle } from '../../__tests__/support/app'
import { closed, frames, isIn, type ModalAppOptions, showModalApp } from '../../__tests__/support/modal-app'
import { finger, isListening, pressBack } from '../../__tests__/support/native-back'
import type { BackTarget } from '../../back'

jest.mock('../../NativeBackGesture', () => ({
  __esModule: true,
  get default() {
    return (require('../../__tests__/support/native-back') as { nativeBack: unknown }).nativeBack
  },
}))

// Without this it replaces Reanimated, and these tests are about how things move
jest.mock('expo-router/build/testing-library/mocks.js', () => ({}))

const onPrevented = jest.fn<(repeat: () => void) => void>()

function Guarded() {
  usePreventRemove(true, ({ repeat }) => onPrevented(repeat))
  return <Text>guarded</Text>
}

let app: Awaited<ReturnType<typeof showModalApp>>

/** A tab two screens deep, and what is pushed over it. */
async function show(hrefs: string[], options: ModalAppOptions = {}) {
  app = await showModalApp({ ...options, routes: { guarded: Guarded } })
  for (const href of ['/search', '/search/more', ...hrefs]) {
    await push(href)
    await settle()
  }
}

/** An open sheet that takes back for its frame, as those of a UI library do. */
const sheet: BackTarget = {
  get size() {
    return frames.tabs?.open ? 1 : 0
  },
  subscribe: () => () => undefined,
  closeTop: () => frames.tabs?.onBack(),
  previewTop: () => null,
}

async function goBack() {
  await pressBack()
  await settle()
}

beforeEach(() => {
  onPrevented.mockClear()
})

describe.each([
  ['the screens', undefined],
  ['a target', [sheet]],
])('back through %s', (_, targets) => {
  it('closes the modal, not the screen under it', async () => {
    await show(['/item/1'], { targets })
    await goBack()
    expect(frames.tabs?.open).toBe(false)
    expect(app.getPathname()).toBe('/search/more')
    await closed('tabs')
    await goBack()
    expect(app.getPathname()).toBe('/search')
  })

  it('goes back inside the modal first', async () => {
    await show(['/wizard', '/wizard/two'], { targets })
    await goBack()
    expect(isReachable('step one')).toBe(true)
    expect(frames.tabs?.open).toBe(true)
    await goBack()
    expect(frames.tabs?.open).toBe(false)
    expect(app.getPathname()).toBe('/search/more')
  })

  it('goes from one modal to the one before', async () => {
    await show(['/item/1', '/other'], { targets })
    await goBack()
    expect(app.getPathname()).toBe('/item/1')
    expect(frames.tabs?.open).toBe(true)
  })

  it('asks a guarded modal', async () => {
    await show(['/guarded'], { targets })
    await goBack()
    expect(onPrevented).toHaveBeenCalledTimes(1)
    expect(frames.tabs?.open).toBe(true)
    await act(async () => onPrevented.mock.lastCall?.[0]())
    expect(frames.tabs?.open).toBe(false)
  })
})

it('takes back while only a modal can', async () => {
  app = await showModalApp()
  expect(isListening()).toBe(false)
  await push('/item/1')
  expect(isListening()).toBe(true)
  await goBack()
  expect(isListening()).toBe(false)
})

it('closes one modal for two backs at once', async () => {
  await show(['/item/1'])
  await act(async () => {
    frames.tabs?.onBack()
    frames.tabs?.onBack()
  })
  expect(app.getPathname()).toBe('/search/more')
})

it('ignores back from a frame that is closing', async () => {
  await show(['/item/1'])
  await goBack()
  await act(async () => frames.tabs?.onBack())
  expect(app.getPathname()).toBe('/search/more')
})

it('previews a step of the modal, not of the tab', async () => {
  await show(['/wizard', '/wizard/two'])
  await finger.start()
  await drag(0.5)
  expect(lookOf('step two').scale).toBeLessThan(1)
  expect(lookOf('more')).toEqual(rest)
  await finger.finish()
  await settle()
  expect(isReachable('step one')).toBe(true)
  expect(isIn('tabs', 'step two')).toBe(false)
})

describe('backCloses', () => {
  it('is for a modal that has nowhere else to go', async () => {
    await show(['/wizard'])
    expect(frames.tabs?.backCloses).toBe(true)
    await push('/wizard/two')
    await settle()
    expect(frames.tabs?.backCloses).toBe(false)
    await goBack()
    expect(frames.tabs?.backCloses).toBe(true)
    await push('/other')
    expect(frames.tabs?.backCloses).toBe(false)
  })

  it('is not for a link to a later step', async () => {
    app = await showModalApp({ initialUrl: '/wizard/two' })
    expect(isIn('tabs', 'step two')).toBe(true)
    expect(frames.tabs?.backCloses).toBe(false)
    await goBack()
    expect(app.getPathname()).toBe('/wizard')
    expect(frames.tabs).toMatchObject({ open: true, backCloses: true })
  })

  it('does not change while the modal closes', async () => {
    await show(['/item/1'])
    await goBack()
    expect(frames.tabs).toMatchObject({ open: false, backCloses: true })
  })

  it('is not for a guarded one', async () => {
    await show(['/guarded'])
    expect(frames.tabs).toMatchObject({ backCloses: false, dismissible: false })
  })
})

it('cannot be dismissed over a guarded screen that is covered', async () => {
  await show(['/guarded', '/other'])
  expect(frames.tabs?.dismissible).toBe(false)
  await act(async () => frames.tabs?.onDismiss())
  expect(app.getPathname()).toBe('/other')
})
