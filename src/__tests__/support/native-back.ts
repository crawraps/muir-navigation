import { jest } from '@jest/globals'
import { act } from '@testing-library/react-native'

type Listener = (event?: unknown) => void

const listeners = { start: new Set<Listener>(), progress: new Set<Listener>(), cancel: new Set<Listener>(), back: new Set<Listener>() }

function emitter(name: keyof typeof listeners) {
  return (listener: Listener) => {
    listeners[name].add(listener)
    return { remove: () => listeners[name].delete(listener) }
  }
}

/** Stands in for the Android module. */
export const nativeBack = {
  setEnabled: jest.fn<(enabled: boolean) => void>(),
  leave: jest.fn<() => void>(),
  onStart: emitter('start'),
  onProgress: emitter('progress'),
  onCancel: emitter('cancel'),
  onBack: emitter('back'),
}

function emit(name: keyof typeof listeners, event?: unknown) {
  return act(async () => {
    for (const listener of [...listeners[name]]) listener(event)
  })
}

export const finger = {
  start: (event: { edge?: 'left' | 'right'; progress?: number; y?: number } = {}) => emit('start', { edge: 'left', progress: 0, y: 0, ...event }),
  move: (progress: number, y = 0) => emit('progress', { progress, y }),
  cancel: () => emit('cancel'),
  finish: () => emit('back'),
}

/** The back button, or a gesture on a phone that sends no frames. */
export const pressBack = finger.finish

/** Whether back was last asked to come to JavaScript. */
export const isListening = () => nativeBack.setEnabled.mock.lastCall?.[0] ?? false
