import type { BackEdge } from '../../motion'

/** Follows a back gesture on something that is about to close. */
export type BackPreview = {
  /** 0 at rest, 1 at the end of the gesture. */
  progress(progress: number): void
  /** The gesture finished: close it. */
  commit(): void
  cancel(): void
}

/** Something that takes back before the navigator does, such as open sheets. */
export type BackTarget = {
  /** How many things are open. */
  readonly size: number
  /** Calls the listener whenever `size` changes. */
  subscribe(listener: () => void): () => void
  closeTop(): void
  /** `null` when the top one cannot follow the gesture; it is then closed at the end of it. */
  previewTop(): BackPreview | null
}

/** Follows a back gesture on a screen; `drag` is how far down the finger has moved. */
export type Scrub = {
  progress(progress: number, drag: number): void
  /** The gesture finished: go back. */
  commit(): void
  cancel(): void
}

export type Navigator = {
  /** 0 for the page, more for what is in a modal. The higher one goes first. */
  layer: number
  /** How many navigators it sits in. */
  depth: number
  /** Whether its screen is the one the person sees. */
  active: boolean
  canGoBack: boolean
  back(): void
  preview(edge: BackEdge): Scrub | null
}

export type BackStart = { edge: BackEdge; progress: number; y: number }
export type BackMove = { progress: number; y: number }
