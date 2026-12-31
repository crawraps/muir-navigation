import { use, useId, useLayoutEffect, useRef, useState } from 'react'
import { ModalRegistryContext, type ModalSession } from '../../shared/modals'
import { StackScopeContext } from '../../shared/scope'

/** Hands a stack's modals to an outlet while the stack is on screen. Returns `false` when there is none, and the stack has to draw them itself. */
export function useModalSession(session: ModalSession | null): boolean {
  const registry = use(ModalRegistryContext)
  const { layer, active } = use(StackScopeContext)
  const id = useId()
  // Undefined until every outlet of this render is known, which is still before it is painted
  const [outlet, setOutlet] = useState<string | null>()

  const hasModals = useRef(false)

  useLayoutEffect(() => {
    if (!registry) return
    const unsubscribe = registry.subscribe(() => {
      const next = registry.outletOf(id)
      // The cards of a stack that is out of sight stay cards, and keep their state
      setOutlet(current => (next === undefined && current === null && hasModals.current ? null : next))
    })
    return () => {
      unsubscribe()
      registry.remove(id)
    }
  }, [registry, id])

  // Again after every render, so that the outlet always draws the screens as they are
  useLayoutEffect(() => {
    hasModals.current = session !== null
    if (session && active) registry?.publish(id, layer, session)
    else registry?.close(id)
    if (!session) setOutlet(current => current ?? undefined)
  })

  return registry !== null && outlet !== null
}
