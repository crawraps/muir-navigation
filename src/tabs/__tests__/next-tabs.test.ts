import { describe, expect, it } from '@jest/globals'
import { finishSwitch, nextTabs } from '../lib/next-tabs'

const order = ['home', 'search', 'settings']
const still = { active: 'home', transition: null }

describe('nextTabs', () => {
  it('changes nothing while the same tab is active', () => {
    expect(nextTabs(still, 'home', order)).toBe(still)
  })

  it('goes forward to a later tab and back to an earlier one', () => {
    const later = nextTabs(still, 'settings', order)
    expect(later).toMatchObject({ active: 'settings', transition: { from: 'home', to: 'settings', forward: true } })
    expect(nextTabs(later, 'search', order)).toMatchObject({ active: 'search', transition: { from: 'settings', to: 'search', forward: false } })
  })
})

describe('finishSwitch', () => {
  it('ends only the switch it was started for', () => {
    const first = nextTabs(still, 'settings', order)
    const second = nextTabs(first, 'search', order)
    expect(finishSwitch(second, first.transition?.id ?? -1)).toBe(second)
    expect(finishSwitch(second, second.transition?.id ?? -1)).toEqual({ active: 'search', transition: null })
  })
})
