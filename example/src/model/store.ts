import { useSyncExternalStore } from 'react'

/** A value that outlives the screens that change it. */
export function createStore<T>(value: T) {
  let current = value
  const listeners = new Set<() => void>()
  const get = () => current
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }

  return {
    get,
    subscribe,
    set(next: T) {
      current = next
      for (const listener of listeners) listener()
    },
    use: () => useSyncExternalStore(subscribe, get),
  }
}
