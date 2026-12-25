import { cancelFrames, commitFrames, type Frames, type MotionLevel, mixFrames, type NavigationMotion, popFrames, previewFrames, pushFrames, reducedFrames } from '../../motion'
import type { Transition } from '../model/types'

/** Both screens of a transition as they look now. */
export function transitionFrames({ kind, edge, values }: Transition, motion: NavigationMotion, level: MotionLevel): Frames {
  'worklet'
  const progress = values.progress.value
  if (kind === 'preview') {
    const held = previewFrames(progress, edge, values.drag.value, motion)
    const settle = values.settle.value
    if (settle === 0) return held
    return mixFrames(held, values.outcome.value === 'commit' ? commitFrames(held, motion) : cancelFrames(motion), settle)
  }
  if (level === 'reduced') return reducedFrames(kind === 'push' ? progress : 1 - progress)
  return kind === 'push' ? pushFrames(progress, motion) : popFrames(progress, motion)
}
