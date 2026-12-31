import { type ComponentType, use, useId, useLayoutEffect, useState } from 'react'
import { type ModalEntry, ModalRegistryContext } from '../../shared/modals'
import { StackScopeContext } from '../../shared/scope'
import type { ModalFrameProps } from '../model/types'
import { ModalContent } from './modal-content'

export type ModalOutletProps = {
  /** What modals are shown in, such as a sheet or a dialog. */
  frame: ComponentType<ModalFrameProps>
}

/** Where modal screens are drawn: put one in each layout that modals belong to. The deepest one on screen is used. */
export function ModalOutlet({ frame: Frame }: ModalOutletProps) {
  const registry = use(ModalRegistryContext)
  const { layer, depth, active } = use(StackScopeContext)
  const id = useId()
  const [entries, setEntries] = useState<readonly ModalEntry[]>([])

  useLayoutEffect(() => {
    if (!registry) return
    const unsubscribe = registry.subscribe(() => {
      const next = registry.entriesIn(id)
      setEntries(current => (isSame(current, next) ? current : next))
    })
    return () => {
      unsubscribe()
      registry.removeOutlet(id)
    }
  }, [registry, id])

  useLayoutEffect(() => registry?.setOutlet(id, { layer, depth, active }), [registry, id, layer, depth, active])

  return entries.map(entry => (
    <Frame
      backCloses={entry.session.routes.length === 1 && !entry.session.guarded}
      dismissible={!entry.session.guarded}
      key={entry.id}
      onBack={() => {
        if (entry.open) entry.session.pop()
      }}
      onClosed={() => registry?.finish(entry.id)}
      onDismiss={() => {
        if (entry.open && !entry.session.guarded) entry.session.popAll()
      }}
      open={entry.open}
    >
      <ModalContent layer={entry.layer} open={entry.open} session={entry.session} />
    </Frame>
  ))
}

function isSame(a: readonly ModalEntry[], b: readonly ModalEntry[]): boolean {
  return a.length === b.length && a.every((entry, index) => entry === b[index])
}
