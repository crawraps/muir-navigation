import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, render } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'
import { Text } from 'react-native'
import { push, settle } from '../../__tests__/support/app'
import { isListening, nativeBack, pressBack } from '../../__tests__/support/native-back'
import { Stack } from '../../expo-router'
import { BackProvider, type BackTarget, useExitGuard } from '..'

let mockIsIOS = false

jest.mock('../../NativeBackGesture', () => ({
  __esModule: true,
  get default() {
    if (mockIsIOS) return null
    return (require('../../__tests__/support/native-back') as { nativeBack: unknown }).nativeBack
  },
}))

// Without this it replaces Reanimated, which the stack moves with
jest.mock('expo-router/build/testing-library/mocks.js', () => ({}))

type OnExit = (leave: () => void) => void

function Guard({ onExit }: { onExit: OnExit }) {
  useExitGuard(onExit)
  return null
}

const show = (...guards: OnExit[]) => (
  <BackProvider>
    {guards.map((onExit, index) => (
      <Guard key={String(index)} onExit={onExit} />
    ))}
  </BackProvider>
)

beforeEach(() => {
  mockIsIOS = false
  nativeBack.setEnabled.mockClear()
  nativeBack.leave.mockClear()
})

describe('on the first screen', () => {
  it('asks before leaving, and leaves when told', async () => {
    const onExit = jest.fn<OnExit>()
    await render(show(onExit))
    expect(isListening()).toBe(true)
    await pressBack()
    expect(onExit).toHaveBeenCalledTimes(1)
    expect(nativeBack.leave).not.toHaveBeenCalled()
    await act(async () => onExit.mock.lastCall?.[0]())
    expect(nativeBack.leave).toHaveBeenCalledTimes(1)
  })

  it('asks again after coming back', async () => {
    const onExit = jest.fn<OnExit>(leave => leave())
    await render(show(onExit))
    await pressBack()
    await pressBack()
    expect(onExit).toHaveBeenCalledTimes(2)
  })
})

it('comes after the screens', async () => {
  const onExit = jest.fn<OnExit>()
  const renderLayout = () => (
    <BackProvider>
      <Guard onExit={onExit} />
      <Stack />
    </BackProvider>
  )
  const app = await renderRouter({ _layout: renderLayout, index: () => <Text>home</Text>, about: () => <Text>about</Text> })
  await push('/about')
  await settle()
  await pressBack()
  await settle()
  expect(app.getPathname()).toBe('/')
  expect(onExit).not.toHaveBeenCalled()
  await pressBack()
  expect(onExit).toHaveBeenCalledTimes(1)
})

it('comes after an open target', async () => {
  const onExit = jest.fn<OnExit>()
  const target = { size: 1, subscribe: () => () => undefined, closeTop: jest.fn(), previewTop: () => null } satisfies BackTarget
  await render(
    <BackProvider targets={[target]}>
      <Guard onExit={onExit} />
    </BackProvider>,
  )
  await pressBack()
  expect(target.closeTop).toHaveBeenCalledTimes(1)
  expect(onExit).not.toHaveBeenCalled()
})

it('is the latest of two', async () => {
  const [first, second] = [jest.fn<OnExit>(), jest.fn<OnExit>()]
  const app = await render(show(first, second))
  await pressBack()
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledTimes(1)
  await app.rerender(show(first))
  await pressBack()
  expect(first).toHaveBeenCalledTimes(1)
  await app.rerender(show())
  expect(isListening()).toBe(false)
})

it('follows a changed callback, and keeps its place', async () => {
  const [old, next, second] = [jest.fn<OnExit>(), jest.fn<OnExit>(), jest.fn<OnExit>()]
  const app = await render(show(old))
  await app.rerender(show(next))
  await pressBack()
  expect(old).not.toHaveBeenCalled()
  expect(next).toHaveBeenCalledTimes(1)
  await app.rerender(show(next, second))
  await app.rerender(show(old, second))
  await pressBack()
  expect(second).toHaveBeenCalledTimes(1)
})

it('does nothing on iOS, which has no back to leave with', async () => {
  mockIsIOS = true
  await expect(render(show(jest.fn<OnExit>()))).resolves.toBeDefined()
  expect(nativeBack.setEnabled).not.toHaveBeenCalled()
})

it('names BackProvider when it is missing', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined)
  await expect(async () => render(<Guard onExit={jest.fn<OnExit>()} />)).rejects.toThrow('BackProvider')
  jest.mocked(console.error).mockRestore()
})
