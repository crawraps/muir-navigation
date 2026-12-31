type Route = { options: { presentation?: 'card' | 'modal' } }

/** Everything from the first modal up goes in the modal. A stack's first screen is never one, as nothing is under it. */
export function splitRoutes<T extends Route>(routes: readonly T[]): { cards: readonly T[]; modals: readonly T[] } {
  const first = routes.findIndex(({ options }, index) => index > 0 && options.presentation === 'modal')
  return first === -1 ? { cards: routes, modals: [] } : { cards: routes.slice(0, first), modals: routes.slice(first) }
}
