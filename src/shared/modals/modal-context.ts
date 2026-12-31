import { createContext } from 'react'
import type { ModalRegistry } from './modal-registry'

export const ModalRegistryContext = createContext<ModalRegistry | null>(null)
