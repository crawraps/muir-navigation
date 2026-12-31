import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, render } from '@testing-library/react-native'
import { useEffect, useId } from 'react'
import { finger, isListening, nativeBack, pressBack } from '../../__tests__/support/native-back'
import { BackProvider, type BackTarget, type Navigator, useBackController } from '..'
import { shouldFinish } from '../lib/should-finish'
import { createBackController } from '../model/back-controller'

jest.mock('../../NativeBackGesture', () => ({
  __esModule: true,
  get default() {
    return (require('../../__tests__/support/native-back') as { nativeBack: unknown }).nativeBack
  },
}))

function createTarget(size: number, withPreview = true) {
  const listeners = new Set<() => void>()
  const preview = { progress: jest.fn(), commit: jest.fn(), cancel: jest.fn() }
  const target = {
    size,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    closeTop: jest.fn(),
    previewTop: jest.fn(() => (withPreview ? preview : null)),
  } satisfies BackTarget
  const resize = (next: number) =>
    act(async () => {
      target.size = next
      for (const listener of listeners) listener()
    })
  return { target, preview, resize }
}

function createNavigator(canGoBack = true) {
  const scrub = { progress: jest.fn(), commit: jest.fn(), cancel: jest.fn() }
  const navigator = { layer: 0, depth: 0, active: true, canGoBack, back: jest.fn(), preview: jest.fn(() => scrub) } satisfies Navigator
  return { navigator, scrub }
}

function Registered({ navigator }: { navigator: Navigator }) {
  const controller = useBackController()
  const id = useId()
  useEffect(() => {
    controller?.update(id, navigator)
    return () => controller?.remove(id)
  }, [controller, id, navigator])
  return null
}

function show(targets: BackTarget[], ...navigators: Navigator[]) {
  return render(
    <BackProvider targets={targets}>
      {navigators.map((navigator, index) => (
        <Registered key={String(index)} navigator={navigator} />
      ))}
    </BackProvider>,
  )
}

beforeEach(() => {
  nativeBack.setEnabled.mockClear()
})

describe('order', () => {
  it('closes the first open target instead of going back', async () => {
    const [closed, open] = [createTarget(0), createTarget(1)]
    const { navigator } = createNavigator()
    await show([closed.target, open.target], navigator)
    await pressBack()
    expect(closed.target.closeTop).not.toHaveBeenCalled()
    expect(open.target.closeTop).toHaveBeenCalledTimes(1)
    expect(navigator.back).not.toHaveBeenCalled()
  })

  it('goes back when no target is open', async () => {
    const { target } = createTarget(0)
    const { navigator } = createNavigator()
    await show([target], navigator)
    await pressBack()
    expect(navigator.back).toHaveBeenCalledTimes(1)
    expect(target.closeTop).not.toHaveBeenCalled()
  })

  it('asks the deepest active navigator that has somewhere to go', async () => {
    const parent = createNavigator().navigator
    const child = { ...createNavigator().navigator, depth: 1 }
    const hidden = { ...createNavigator().navigator, depth: 2, active: false }
    const first = { ...createNavigator(false).navigator, depth: 3 }
    await show([], first, hidden, child, parent)
    await pressBack()
    expect(child.back).toHaveBeenCalledTimes(1)
    for (const other of [parent, hidden, first]) expect(other.back).not.toHaveBeenCalled()
  })

  it('asks what is in a modal before anything under it', async () => {
    const page = { ...createNavigator().navigator, depth: 5 }
    const modal = { ...createNavigator().navigator, layer: 1 }
    await show([], page, modal)
    await pressBack()
    expect(modal.back).toHaveBeenCalledTimes(1)
    expect(page.back).not.toHaveBeenCalled()
  })
})

describe('gesture', () => {
  it('drives the preview of an open target', async () => {
    const { target, preview } = createTarget(1)
    const { navigator } = createNavigator()
    await show([target], navigator)
    await finger.start({ progress: 0.1 })
    await finger.move(0.4)
    expect(preview.progress.mock.calls).toEqual([[0.1], [0.4]])
    await finger.finish()
    expect(preview.commit).toHaveBeenCalledTimes(1)
    expect(target.closeTop).not.toHaveBeenCalled()
    expect(navigator.preview).not.toHaveBeenCalled()
  })

  it('closes a target without a preview once', async () => {
    const { target } = createTarget(1, false)
    await show([target])
    await finger.start()
    await finger.move(0.5)
    await finger.finish()
    expect(target.closeTop).toHaveBeenCalledTimes(1)
  })

  it('leaves a target alone that closed by itself meanwhile', async () => {
    const { target, resize } = createTarget(1, false)
    const { navigator } = createNavigator()
    await show([target], navigator)
    await finger.start()
    await resize(0)
    await finger.finish()
    expect(target.closeTop).not.toHaveBeenCalled()
    expect(navigator.back).not.toHaveBeenCalled()
  })

  it('previews the navigator, with the finger’s height', async () => {
    const { navigator, scrub } = createNavigator()
    await show([], navigator)
    await finger.start({ edge: 'right', progress: 0, y: 300 })
    expect(navigator.preview).toHaveBeenCalledWith('right')
    await finger.move(0.5, 320)
    expect(scrub.progress).toHaveBeenLastCalledWith(0.5, 20)
    await finger.finish()
    expect(scrub.commit).toHaveBeenCalledTimes(1)
  })

  it('cancels', async () => {
    const { navigator, scrub } = createNavigator()
    await show([], navigator)
    await finger.start()
    await finger.cancel()
    expect(scrub.cancel).toHaveBeenCalledTimes(1)
    expect(navigator.back).not.toHaveBeenCalled()
    await pressBack()
    expect(navigator.back).toHaveBeenCalledTimes(1)
  })
})

describe('listening', () => {
  it('leaves back to the system while there is nothing to go back to', async () => {
    const { target, resize } = createTarget(0)
    await show([target], createNavigator(false).navigator)
    expect(isListening()).toBe(false)
    await resize(1)
    expect(isListening()).toBe(true)
    await resize(0)
    expect(isListening()).toBe(false)
  })

  it('takes back while a screen can be left, and lets go when unmounted', async () => {
    const view = await show([], createNavigator().navigator)
    expect(isListening()).toBe(true)
    await view.unmount()
    expect(isListening()).toBe(false)
  })
})

describe('letting go of the pan on iOS', () => {
  it.each([
    [201, 0, true],
    [199, 0, false],
    [40, 600, true],
    [300, -600, false],
  ])('at %d px and %d px/s', (distance, velocity, finishes) => {
    expect(shouldFinish(distance, velocity, 400)).toBe(finishes)
  })
})

describe('one layer', () => {
  it('goes back in its deepest navigator only', () => {
    const controller = createBackController()
    const [page, modal, step] = [createNavigator().navigator, createNavigator().navigator, createNavigator().navigator]
    controller.update('page', page)
    controller.update('modal', { ...modal, layer: 1 })
    expect(controller.canGoBackIn(1, 'modal')).toBe(false)
    controller.update('step', { ...step, layer: 1, depth: 1 })
    expect(controller.canGoBackIn(1, 'modal')).toBe(true)
    expect(controller.backIn(1)).toBe(true)
    expect(step.back).toHaveBeenCalledTimes(1)
    expect(controller.backIn(2)).toBe(false)
    for (const other of [page, modal]) expect(other.back).not.toHaveBeenCalled()
  })

  it('tells when another navigator would take back', () => {
    const controller = createBackController()
    const listener = jest.fn()
    controller.subscribe(listener)
    controller.update('page', createNavigator().navigator)
    controller.update('page', createNavigator().navigator)
    expect(listener).toHaveBeenCalledTimes(1)
    controller.update('step', { ...createNavigator().navigator, depth: 1 })
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
