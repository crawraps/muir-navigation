import type { BackEdge, Frame, Frames, NavigationMotion, TabFrames } from '../model/types'

export const REST: Frame = { x: 0, y: 0, scale: 1, opacity: 1 }

function clamp(value: number, min: number, max: number): number {
  'worklet'
  return Math.min(max, Math.max(min, value))
}

function coveredFrame(cover: number, motion: NavigationMotion): Frame {
  'worklet'
  return { ...REST, scale: 1 - (1 - motion.covered.scale) * cover }
}

/** Both screens when the top one has come in by `cover`, 0 to 1. */
function coverFrames(cover: number, motion: NavigationMotion): Frames {
  'worklet'
  const { distance, fade } = motion.slide
  return {
    top: { ...REST, y: (1 - cover) * distance, opacity: clamp(cover / fade, 0, 1) },
    below: coveredFrame(cover, motion),
  }
}

export function pushFrames(progress: number, motion: NavigationMotion): Frames {
  'worklet'
  return coverFrames(progress, motion)
}

export function popFrames(progress: number, motion: NavigationMotion): Frames {
  'worklet'
  return coverFrames(1 - progress, motion)
}

/** `drag` is how far down the finger has moved since the gesture started. */
export function previewFrames(progress: number, edge: BackEdge, drag: number, motion: NavigationMotion): Frames {
  'worklet'
  const { scale, shift, follow, maxFollow } = motion.preview
  return {
    top: {
      ...REST,
      x: (edge === 'left' ? shift : -shift) * progress,
      y: clamp(drag * follow, -maxFollow, maxFollow),
      scale: 1 - (1 - scale) * progress,
    },
    below: coveredFrame(1 - progress, motion),
  }
}

/** Where a finished gesture ends: the top screen drops and fades from where the finger held it. */
export function commitFrames(held: Frames, motion: NavigationMotion): Frames {
  'worklet'
  return { top: { ...held.top, y: motion.slide.distance, opacity: 0 }, below: REST }
}

export function cancelFrames(motion: NavigationMotion): Frames {
  'worklet'
  return { top: REST, below: coveredFrame(1, motion) }
}

/** The crossfade of reduced motion when the top screen has come in by `cover`. */
export function reducedFrames(cover: number): Frames {
  'worklet'
  return { top: { ...REST, opacity: cover }, below: REST }
}

/** Both tabs of a switch. `forward` brings the new one in from the right. */
export function tabFrames(progress: number, forward: boolean, motion: NavigationMotion): TabFrames {
  'worklet'
  const { distance, fade } = motion.tab
  const shift = forward ? distance : -distance
  return {
    // Counted from 0, since a tab at rest would be at -0 otherwise
    from: { ...REST, x: 0 - shift * progress, opacity: clamp(1 - progress / fade, 0, 1) },
    to: { ...REST, x: 0 + shift * (1 - progress), opacity: clamp((progress - fade) / (1 - fade), 0, 1) },
  }
}

function mixFrame(from: Frame, to: Frame, share: number): Frame {
  'worklet'
  const mix = (a: number, b: number) => a * (1 - share) + b * share
  return { x: mix(from.x, to.x), y: mix(from.y, to.y), scale: mix(from.scale, to.scale), opacity: mix(from.opacity, to.opacity) }
}

export function mixFrames(from: Frames, to: Frames, share: number): Frames {
  'worklet'
  return { top: mixFrame(from.top, to.top, share), below: mixFrame(from.below, to.below, share) }
}
