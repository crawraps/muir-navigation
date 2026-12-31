import type { BackPreview, BackTarget } from '@uilim/navigation'
import { createStore } from './store'

export type OpenSheet = {
  back(): void
  /** `null` while back would not close it. */
  preview(): BackPreview | null
}

const sheets = createStore<readonly OpenSheet[]>([])

export function addSheet(sheet: OpenSheet) {
  sheets.set([...sheets.get(), sheet])
  return () => sheets.set(sheets.get().filter(other => other !== sheet))
}

/** Gives back to the open sheets, the newest first. */
export const openSheets: BackTarget = {
  get size() {
    return sheets.get().length
  },
  subscribe: sheets.subscribe,
  closeTop: () => sheets.get().at(-1)?.back(),
  previewTop: () => sheets.get().at(-1)?.preview() ?? null,
}
