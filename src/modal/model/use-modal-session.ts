import { use, useId, useLayoutEffect, useState } from 'react'
import { ModalRegistryContext, type ModalSession } from '../../shared/modals'
import { StackScopeContext } from '../../shared/scope'

/** Hands a stack's modals to an outlet. Returns `false` when there is none, and the stack has to draw them itself. */
export function useModalSession(session: ModalSession | null): boolean {
  const registry = use(ModalRegistryContext)
  const { layer } = use(StackScopeContext)
  const id = useId()
  // Undefined until every outlet of this render is known, which is still before it is painted
  const [outlet, setOutlet] = useState<string | null>()

  useLayoutEffect(() => {
    if (!registry) return
    const unsubscribe = registry.subscribe(() => setOutlet(registry.outletOf(id)))
    return () => {
      unsubscribe()
      registry.remove(id)
    }
  }, [registry, id])

  // Again after every render, so that the outlet always draws the screens as they are
  useLayoutEffect(() => {
    if (session) registry?.publish(id, layer, session)
    else registry?.close(id)
  })

  return registry !== null && outlet !== null
}
