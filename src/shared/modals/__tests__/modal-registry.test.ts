import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { createModalRegistry, type ModalRegistry, type ModalSession } from '../modal-registry'

const session = {} as ModalSession
let registry: ModalRegistry

beforeEach(() => {
  registry = createModalRegistry()
  registry.setOutlet('page', { layer: 0, depth: 0, active: true })
  registry.setOutlet('tabs', { layer: 0, depth: 1, active: true })
})

describe('the outlet', () => {
  it('is the deepest active one', () => {
    registry.setOutlet('hidden', { layer: 0, depth: 2, active: false })
    registry.publish('a', 0, session)
    expect(registry.outletOf('a')).toBe('tabs')
    registry.setOutlet('modal', { layer: 1, depth: 0, active: true })
    registry.publish('b', 1, session)
    expect(registry.outletOf('b')).toBe('modal')
  })

  it('stays while the modal is open', () => {
    registry.publish('a', 0, session)
    registry.setOutlet('deeper', { layer: 0, depth: 2, active: true })
    registry.setOutlet('tabs', { layer: 0, depth: 1, active: false })
    registry.publish('a', 0, session)
    expect(registry.outletOf('a')).toBe('tabs')
  })

  it('is replaced by the next best when it goes', () => {
    registry.publish('a', 0, session)
    registry.removeOutlet('tabs')
    expect(registry.outletOf('a')).toBe('page')
    registry.removeOutlet('page')
    expect(registry.outletOf('a')).toBeNull()
    registry.setOutlet('new', { layer: 0, depth: 0, active: true })
    expect(registry.outletOf('a')).toBe('new')
  })

  it('is unknown for a modal it has not heard of', () => {
    expect(registry.outletOf('a')).toBeUndefined()
  })
})

describe('an entry', () => {
  it('stays with what it last held until the frame has closed', () => {
    registry.publish('a', 0, session)
    registry.close('a')
    expect(registry.entriesIn('tabs')).toEqual([expect.objectContaining({ id: 'a', open: false, session })])
    registry.finish('a')
    expect(registry.entriesIn('tabs')).toEqual([])
  })

  it('is not finished once it is open again', () => {
    registry.publish('a', 0, session)
    registry.close('a')
    registry.publish('a', 0, session)
    registry.finish('a')
    expect(registry.entriesIn('tabs')).toEqual([expect.objectContaining({ open: true })])
  })

  it('goes at once when nothing draws it', () => {
    registry.publish('a', 0, session)
    registry.close('a')
    registry.removeOutlet('tabs')
    expect(registry.outletOf('a')).toBeUndefined()
  })

  it('is above its own stack and whatever is open already', () => {
    const layerOf = (id: string) => registry.entriesIn('tabs').find(entry => entry.id === id)?.layer
    registry.publish('a', 0, session)
    registry.publish('b', 0, session)
    registry.publish('a', 0, session)
    expect([layerOf('a'), layerOf('b')]).toEqual([1, 2])
    registry.close('b')
    registry.publish('c', 1, session)
    expect(layerOf('c')).toBe(2)
  })

  it('does not tell of a close that changes nothing', () => {
    const listener = jest.fn()
    registry.subscribe(listener)
    registry.close('a')
    registry.publish('a', 0, session)
    registry.close('a')
    registry.close('a')
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
