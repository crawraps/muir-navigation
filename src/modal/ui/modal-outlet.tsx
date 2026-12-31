import { type ComponentType, use, useId, useLayoutEffect, useState } from 'react'
import { useBackController } from '../../back'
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

  return entries.map(entry => <ModalHost entry={entry} frame={Frame} key={entry.id} onClosed={() => registry?.finish(entry.id)} />)
}

type ModalHostProps = ModalOutletProps & { entry: ModalEntry; onClosed(): void }

function ModalHost({ entry: { session, open, layer }, frame: Frame, onClosed }: ModalHostProps) {
  const controller = useBackController()
  const id = useId()
  const [hasSteps, setHasSteps] = useState(false)

  useLayoutEffect(() => {
    if (!controller) return
    const update = () => setHasSteps(controller.canGoBackIn(layer, id))
    const unsubscribe = controller.subscribe(update)
    // The navigators inside have registered already
    update()
    return () => {
      unsubscribe()
      controller.remove(id)
    }
  }, [controller, id, layer])

  // The last to go back in its layer, after the navigators in its screens
  useLayoutEffect(() => {
    controller?.update(id, { layer, depth: 0, active: open, canGoBack: true, back: session.pop, preview: () => null })
  })

  return (
    <Frame
      backCloses={session.routes.length === 1 && !session.guarded && !hasSteps}
      dismissible={!session.guarded}
      onBack={() => {
        if (open) controller?.backIn(layer)
      }}
      onClosed={onClosed}
      onDismiss={() => {
        if (open && !session.guarded) session.popAll()
      }}
      open={open}
    >
      <ModalContent layer={layer} open={open} session={session} />
    </Frame>
  )
}

function isSame(a: readonly ModalEntry[], b: readonly ModalEntry[]): boolean {
  return a.length === b.length && a.every((entry, index) => entry === b[index])
}
