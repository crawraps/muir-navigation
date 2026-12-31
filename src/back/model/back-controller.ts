import type { BackMove, BackStart, BackTarget, Navigator, Scrub } from './types'

type Gesture = { startY: number; scrub: Scrub | null; finish(): void }

export type BackController = {
  /** Whether anything here would take back. */
  isListening(): boolean
  /** Calls the listener when that changes, or when another navigator would go back. */
  subscribe(listener: () => void): () => void
  setTargets(targets: readonly BackTarget[]): () => void
  /** Adds a navigator, or replaces what it said before. */
  update(id: string, navigator: Navigator): void
  remove(id: string): void
  /** Adds what is asked when nothing else takes back; the latest one is. */
  addExitGuard(guard: () => void): () => void
  start(event: BackStart): void
  move(event: BackMove): void
  cancel(): void
  /** Back was pressed, or the gesture finished. */
  back(): void
  /** Goes back in the deepest navigator of one layer, and tells whether there was one. */
  backIn(layer: number): boolean
  /** Whether a navigator of this layer could go back, other than the one with the ID `except`. */
  canGoBackIn(layer: number, except?: string): boolean
}

/** Decides what takes back: the first target with something open, then the deepest navigator on screen, those in a modal before those under it, then the exit guard. */
export function createBackController(): BackController {
  const listeners = new Set<() => void>()
  const navigators = new Map<string, Navigator>()
  const exitGuards = new Set<() => void>()
  let targets: readonly BackTarget[] = []
  let gesture: Gesture | null = null
  let listening = false
  let topId: string | undefined

  const openTarget = () => targets.find(target => target.size > 0)
  const ready = () => [...navigators].filter(([, { active, canGoBack }]) => active && canGoBack).sort(([, a], [, b]) => b.layer - a.layer || b.depth - a.depth)
  const readyIn = (layer: number) => ready().filter(([, navigator]) => navigator.layer === layer)
  const topNavigator = () => ready()[0]?.[1]

  function refresh() {
    const nextId = ready()[0]?.[0]
    const next = openTarget() !== undefined || nextId !== undefined || exitGuards.size > 0
    if (next === listening && nextId === topId) return
    listening = next
    topId = nextId
    for (const listener of listeners) listener()
  }

  /** What the gesture that starts now moves, and what happens when it finishes. */
  function begin({ edge, y }: BackStart): Gesture | null {
    const target = openTarget()
    if (target) {
      const preview = target.previewTop()
      const close = () => {
        if (target.size > 0) target.closeTop()
      }
      if (!preview) return { startY: y, scrub: null, finish: close }
      const scrub: Scrub = { progress: progress => preview.progress(progress), commit: () => preview.commit(), cancel: () => preview.cancel() }
      return { startY: y, scrub, finish: scrub.commit }
    }

    const navigator = topNavigator()
    if (!navigator) return null
    const scrub = navigator.preview(edge)
    return { startY: y, scrub, finish: scrub ? scrub.commit : () => topNavigator()?.back() }
  }

  const controller: BackController = {
    isListening: () => listening,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setTargets(next) {
      targets = next
      const unsubscribe = next.map(target => target.subscribe(refresh))
      refresh()
      return () => {
        for (const stop of unsubscribe) stop()
      }
    },
    update(id, navigator) {
      navigators.set(id, navigator)
      refresh()
    },
    remove(id) {
      navigators.delete(id)
      refresh()
    },
    addExitGuard(guard) {
      exitGuards.add(guard)
      refresh()
      return () => {
        exitGuards.delete(guard)
        refresh()
      }
    },
    start(event) {
      controller.cancel()
      gesture = begin(event)
      controller.move(event)
    },
    move({ progress, y }) {
      if (gesture) gesture.scrub?.progress(progress, y - gesture.startY)
    },
    cancel() {
      gesture?.scrub?.cancel()
      gesture = null
    },
    back() {
      const finished = gesture
      gesture = null
      if (finished) return finished.finish()

      const target = openTarget()
      if (target) return target.closeTop()
      const navigator = topNavigator()
      if (navigator) navigator.back()
      else [...exitGuards].at(-1)?.()
    },
    backIn(layer) {
      const navigator = readyIn(layer)[0]?.[1]
      navigator?.back()
      return navigator !== undefined
    },
    canGoBackIn: (layer, except) => readyIn(layer).some(([id]) => id !== except),
  }
  return controller
}
