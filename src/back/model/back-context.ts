import { createContext, use } from 'react'
import type { BackController } from './back-controller'

export const BackContext = createContext<BackController | null>(null)

/** `null` outside a `BackProvider`, where screens go back without a preview. */
export function useBackController(): BackController | null {
  return use(BackContext)
}
