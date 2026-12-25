import type { BackMove, BackStart, BackTarget, Navigator, Scrub } from './types'

type Gesture = { startY: number; scrub: Scrub | null; finish(): void }

export type BackController = {
  /** Whether anything here would take back. */
  isListening(): boolean
  subscribe(listener: () => void): () => void
  setTargets(targets: readonly BackTarget[]): () => void
  /** Adds a navigator, or replaces what it said before. */
  update(id: string, navigator: Navigator): void
  remove(id: string): void
  start(event: BackStart): void
  move(event: BackMove): void
  cancel(): void
  /** Back was pressed, or the gesture finished. */
  back(): void
}

/** Decides what takes back: the first target with something open, then the deepest navigator on screen. */
export function createBackController(): BackController {
  const listeners = new Set<() => void>()
  const navigators = new Map<string, Navigator>()
  let targets: readonly BackTarget[] = []
  let gesture: Gesture | null = null
  let listening = false

  const openTarget = () => targets.find(target => target.size > 0)
  const topNavigator = () => [...navigators.values()].filter(({ active, canGoBack }) => active && canGoBack).sort((a, b) => b.depth - a.depth)[0]

  function refresh() {
    const next = openTarget() !== undefined || topNavigator() !== undefined
    if (next === listening) return
    listening = next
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
      if (target) target.closeTop()
      else topNavigator()?.back()
    },
  }
  return controller
}
