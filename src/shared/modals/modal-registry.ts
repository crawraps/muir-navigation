import type { ReactNode } from 'react'
import type { MotionLevel, NavigationMotion } from '../../motion'

export type ModalRoute = {
  key: string
  /** Whether it stays mounted while it is covered. */
  keep: boolean
  content: ReactNode
}

/** The open modals of one stack, which share a frame. */
export type ModalSession = {
  /** The visible one last. */
  routes: readonly ModalRoute[]
  /** Whether one of them asks before it is removed. */
  guarded: boolean
  motion: NavigationMotion
  level: MotionLevel
  /** Goes back from the visible one. */
  pop(): void
  /** Closes all of them. */
  popAll(): void
}

export type ModalEntry = {
  /** The ID of the stack. */
  id: string
  /** What the stack's modals are, or were while they close. */
  session: ModalSession
  open: boolean
  layer: number
  /** The ID of the outlet that draws it. */
  outlet: string | null
}

export type OutletPlace = { layer: number; depth: number; active: boolean }

export type ModalRegistry = {
  subscribe(listener: () => void): () => void
  setOutlet(id: string, place: OutletPlace): void
  removeOutlet(id: string): void
  /** Tells what the open modals of a stack are; `layer` is that of the stack. */
  publish(id: string, layer: number, session: ModalSession): void
  /** The stack has no modals any more. */
  close(id: string): void
  /** The frame of a stack's modals has finished closing. */
  finish(id: string): void
  remove(id: string): void
  /** The outlet that draws a stack's modals: `null` for none, `undefined` when it has no modals. */
  outletOf(id: string): string | null | undefined
  /** What an outlet draws, the oldest first. */
  entriesIn(outlet: string): readonly ModalEntry[]
}

/** Brings the modals of the stacks to the outlets of the layouts. */
export function createModalRegistry(): ModalRegistry {
  const listeners = new Set<() => void>()
  const outlets = new Map<string, OutletPlace>()
  const entries = new Map<string, ModalEntry>()

  const notify = () => {
    for (const listener of [...listeners]) listener()
  }

  function bestOutlet(): string | null {
    const active = [...outlets].filter(([, place]) => place.active)
    const [best] = active.sort(([, a], [, b]) => b.layer - a.layer || b.depth - a.depth)
    return best?.[0] ?? null
  }

  /** The modals keep their outlet for as long as it is there, since moving them would lose their state. */
  function place() {
    for (const [id, entry] of entries) {
      if (entry.outlet !== null && outlets.has(entry.outlet)) continue
      if (entry.open) entries.set(id, { ...entry, outlet: bestOutlet() })
      else entries.delete(id)
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setOutlet(id, next) {
      outlets.set(id, next)
      place()
      notify()
    },
    removeOutlet(id) {
      outlets.delete(id)
      place()
      notify()
    },
    publish(id, layer, session) {
      const entry = entries.get(id)
      if (entry?.open) entries.set(id, { ...entry, session })
      else {
        const below = [...entries.values()].filter(({ open }) => open).map(other => other.layer)
        entries.delete(id)
        entries.set(id, { id, session, open: true, layer: Math.max(layer, ...below) + 1, outlet: entry?.outlet ?? bestOutlet() })
      }
      notify()
    },
    close(id) {
      const entry = entries.get(id)
      if (!entry?.open) return
      entries.set(id, { ...entry, open: false })
      place()
      notify()
    },
    finish(id) {
      if (entries.get(id)?.open !== false) return
      entries.delete(id)
      notify()
    },
    remove(id) {
      if (entries.delete(id)) notify()
    },
    outletOf: id => entries.get(id)?.outlet,
    entriesIn: outlet => [...entries.values()].filter(entry => entry.outlet === outlet),
  }
}
