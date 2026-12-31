import { describe, expect, it } from '@jest/globals'
import { cancelFrames, commitFrames, mixFrames, motion, popFrames, previewFrames, pushFrames, reducedFrames, tabFrames } from '..'

const rest = { x: 0, y: 0, scale: 1, opacity: 1 }

describe('push', () => {
  it.each([
    [0, { x: 0, y: 30, scale: 1, opacity: 0 }, 1],
    [0.5, { x: 0, y: 15, scale: 1, opacity: 0.5 / 0.65 }, 0.99],
    [1, rest, 0.98],
  ])('at %d slides the top screen in over the covered one', (progress, top, belowScale) => {
    const frames = pushFrames(progress, motion)
    expect(frames.top).toEqual(top)
    expect(frames.below.scale).toBeCloseTo(belowScale, 10)
    expect(frames.below.opacity).toBe(1)
  })
})

describe('pop', () => {
  it.each([0, 0.5, 1])('at %d is a push run backwards', progress => {
    expect(popFrames(progress, motion)).toEqual(pushFrames(1 - progress, motion))
  })
})

describe('preview', () => {
  it('rests at 0', () => {
    const frames = previewFrames(0, 'left', 0, motion)
    expect(frames.top).toEqual(rest)
    expect(frames.below.scale).toBeCloseTo(0.98, 10)
  })

  it('shrinks the top screen and moves it away from the edge', () => {
    expect(previewFrames(0.5, 'left', 0, motion).top).toEqual({ x: 4, y: 0, scale: 0.95, opacity: 1 })
    expect(previewFrames(1, 'left', 0, motion).top).toEqual({ x: 8, y: 0, scale: 0.9, opacity: 1 })
    expect(previewFrames(1, 'right', 0, motion).top.x).toBe(-8)
    expect(previewFrames(1, 'left', 0, motion).below.scale).toBe(1)
  })

  it('follows a tenth of the finger’s height, up to 24', () => {
    expect(previewFrames(1, 'left', 100, motion).top.y).toBe(10)
    expect(previewFrames(1, 'left', 1000, motion).top.y).toBe(24)
    expect(previewFrames(1, 'left', -1000, motion).top.y).toBe(-24)
  })

  it('drops and fades from where the finger let go when it finishes', () => {
    const held = previewFrames(0.5, 'left', 100, motion)
    expect(commitFrames(held, motion)).toEqual({ top: { x: 4, y: 30, scale: 0.95, opacity: 0 }, below: rest })
  })

  it('returns to rest when it is cancelled', () => {
    expect(cancelFrames(motion)).toEqual({ top: rest, below: { ...rest, scale: 0.98 } })
  })
})

it('mixes two frames', () => {
  const from = previewFrames(1, 'left', 0, motion)
  const to = commitFrames(from, motion)
  expect(mixFrames(from, to, 0)).toEqual(from)
  expect(mixFrames(from, to, 0.5).top).toEqual({ x: 8, y: 15, scale: 0.9, opacity: 0.5 })
  expect(mixFrames(from, to, 1)).toEqual(to)
})

it('only crossfades when motion is reduced', () => {
  expect(reducedFrames(0.25)).toEqual({ top: { ...rest, opacity: 0.25 }, below: rest })
})

describe('tab', () => {
  it('has the timing of the web', () => {
    expect(motion.tab).toEqual({ timing: { duration: 135, curve: [0.2, 0, 0, 1] }, distance: 30, fade: 0.6 })
  })

  it('fades the old tab out, then the new one in, both moving away from it', () => {
    expect(tabFrames(0, true, motion)).toEqual({ from: rest, to: { ...rest, x: 30, opacity: 0 } })
    const middle = tabFrames(0.6, true, motion)
    expect([middle.from.opacity, middle.to.opacity]).toEqual([0, 0])
    expect(middle.from.x).toBeCloseTo(-18, 10)
    expect(middle.to.x).toBeCloseTo(12, 10)
    expect(tabFrames(1, true, motion)).toEqual({ from: { ...rest, x: -30, opacity: 0 }, to: rest })
  })

  it('mirrors when it goes back', () => {
    expect(tabFrames(0, false, motion).to.x).toBe(-30)
    expect(tabFrames(1, false, motion).from.x).toBe(30)
  })
})
