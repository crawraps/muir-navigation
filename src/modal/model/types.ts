import type { ReactNode } from 'react'

/** What a frame, such as a sheet or a dialog, is given. */
export type ModalFrameProps = {
  /** Whether it is open. It stays mounted while it closes. */
  open: boolean
  /** Whether the person may close it by pressing outside or dragging. `false` while a screen in it asks before it closes. */
  dismissible: boolean
  /** Whether back would close it, rather than go back inside it. Only then may it follow the back gesture. */
  backCloses: boolean
  /** Back was pressed, or its gesture finished. */
  onBack(): void
  /** The person closed it another way. */
  onDismiss(): void
  /** It has finished closing, and may be removed. */
  onClosed(): void
  children?: ReactNode
}
