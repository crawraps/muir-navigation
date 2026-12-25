import { describe, expect, it } from '@jest/globals'
import { commitPreview, finishTransition, firstStack, nextStack, startPreview } from '../lib/next-stack'

const show = (...keys: string[]) => firstStack(keys)

describe('nextStack', () => {
  it('starts at rest', () => {
    expect(show('a', 'b')).toMatchObject({ drawn: ['a', 'b'], transition: null })
  })

  it('pushes over the screen that was on top', () => {
    expect(nextStack(show('a'), ['a', 'b'])).toMatchObject({ drawn: ['a', 'b'], transition: { kind: 'push', top: 'b', below: 'a' } })
  })

  it('keeps a popped screen until its animation ends', () => {
    const popping = nextStack(show('a', 'b'), ['a'])
    expect(popping).toMatchObject({ drawn: ['a', 'b'], transition: { kind: 'pop', top: 'b', below: 'a' } })
    expect(finishTransition(popping, popping.transition!.id)).toMatchObject({ drawn: ['a'], transition: null })
  })

  it('pops several screens at once under the one that was on top', () => {
    expect(nextStack(show('a', 'b', 'c'), ['a'])).toMatchObject({ drawn: ['a', 'c'], transition: { kind: 'pop', top: 'c', below: 'a' } })
  })

  it('draws a replaced screen under the new one', () => {
    const replaced = nextStack(show('a', 'b'), ['a', 'c'])
    expect(replaced).toMatchObject({ drawn: ['a', 'b', 'c'], transition: { kind: 'push', top: 'c', below: 'b' } })
    expect(finishTransition(replaced, replaced.transition!.id).drawn).toEqual(['a', 'c'])
  })

  it('finishes a pop at once when a screen is pushed during it', () => {
    const popping = nextStack(show('a', 'b'), ['a'])
    const pushed = nextStack(popping, ['a', 'c'])
    expect(pushed).toMatchObject({ drawn: ['a', 'c'], transition: { kind: 'push', top: 'c', below: 'a' } })
    // The end of the replaced animation changes nothing
    expect(finishTransition(pushed, popping.transition!.id)).toBe(pushed)
  })

  it('animates nothing when a covered screen changes', () => {
    expect(nextStack(show('a', 'b', 'c'), ['b', 'c'])).toMatchObject({ drawn: ['b', 'c'], transition: null })
  })

  it('stays the same when the screens do', () => {
    const stack = nextStack(show('a'), ['a', 'b'])
    expect(nextStack(stack, ['a', 'b'])).toBe(stack)
  })
})

describe('preview', () => {
  it('carries on into the pop it previewed', () => {
    const previewing = startPreview(show('a', 'b'), 'left')
    expect(previewing.transition).toMatchObject({ kind: 'preview', top: 'b', below: 'a', edge: 'left' })
    const committed = commitPreview(previewing, previewing.transition!.id)
    const popped = nextStack(committed, ['a'])
    expect(popped.transition).toBe(committed.transition)
    expect(popped.transition).toMatchObject({ kind: 'preview', id: previewing.transition!.id })
    expect(popped.drawn).toEqual(['a', 'b'])
    expect(finishTransition(popped, previewing.transition!.id).drawn).toEqual(['a'])
  })

  it('gives way to a pop that is not its own', () => {
    const previewing = startPreview(show('a', 'b'), 'left')
    const popped = nextStack(previewing, ['a'])
    expect(popped.transition).toMatchObject({ kind: 'pop', top: 'b', below: 'a' })
    // The gesture ends too late to change anything
    expect(commitPreview(popped, previewing.transition!.id)).toBe(popped)
  })

  it('gives way to a push', () => {
    const pushed = nextStack(startPreview(show('a', 'b'), 'left'), ['a', 'b', 'c'])
    expect(pushed.transition).toMatchObject({ kind: 'push', top: 'c', below: 'b' })
  })

  it('has nothing to preview on the first screen', () => {
    const stack = show('a')
    expect(startPreview(stack, 'left')).toBe(stack)
  })
})
