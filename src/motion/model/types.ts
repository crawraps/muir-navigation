/** Control points of a cubic Bézier curve: x1, y1, x2, y2. */
export type Curve = readonly [number, number, number, number]

/** A curve and its length in milliseconds, or a spring; a spring's `duration` is the one it seems to have. */
export type Timing = { duration: number; curve: Curve } | { spring: { bounce: number; duration: number } }

/** Every value of the motion, in density-independent pixels, milliseconds and scale factors. */
export type NavigationMotion = {
  /** Switching tabs: the old one fades out, then the new one fades in. */
  tab: {
    timing: Timing
    /** How far both tabs move, away from the one that opens. */
    distance: number
    /** The share of the switch over which the old tab fades out; the new one fades in over the rest. */
    fade: number
  }
  /** The top screen of a push or a pop: it comes from below and fades. */
  slide: {
    distance: number
    /** The share of the transition over which it fades in, or out when leaving. */
    fade: number
  }
  push: { timing: Timing }
  pop: { timing: Timing }
  /** The screen under the top one. */
  covered: { scale: number }
  /** A back gesture that is still held. */
  preview: {
    /** The top screen's scale at the end of the gesture. */
    scale: number
    /** How far the top screen moves away from the swiped edge. */
    shift: number
    /** The share of the finger's vertical travel the top screen follows. */
    follow: number
    maxFollow: number
    /** Finishing from where the finger let go. */
    commit: Timing
    /** Returning to rest when the gesture is cancelled. */
    cancel: Timing
  }
  /** The crossfade that replaces every transition when motion is reduced. */
  reduced: { timing: Timing }
}

/** Changes to the default motion. */
export type MotionOverrides = { [Part in keyof NavigationMotion]?: Partial<NavigationMotion[Part]> }

/** `system` follows the device: a crossfade without a preview when motion is reduced. */
export type MotionStrength = 'system' | MotionLevel
export type MotionLevel = 'full' | 'reduced' | 'none'

/** The edge a back gesture started from. */
export type BackEdge = 'left' | 'right'

/** The look of one screen at one moment. */
export type Frame = { x: number; y: number; scale: number; opacity: number }

/** The look of both tabs of a switch. */
export type TabFrames = { from: Frame; to: Frame }

/** The look of both screens of a transition. */
export type Frames = { top: Frame; below: Frame }
