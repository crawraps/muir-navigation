import type { MotionStrength } from '@uilim/navigation'
import { createStore } from './store'

export const asksBeforeExit = createStore(false)
export const motionStrength = createStore<MotionStrength>('system')
export const isSlow = createStore(false)
