/** Faster than this, a flick decides by its direction alone. */
const FLICK_SPEED = 500

/** Whether letting go here goes back; both values grow away from the edge. */
export function shouldFinish(distance: number, velocity: number, width: number): boolean {
  if (Math.abs(velocity) >= FLICK_SPEED) return velocity > 0
  return distance > width / 2
}
