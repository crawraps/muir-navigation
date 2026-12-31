import { expect, it } from '@jest/globals'
import { splitRoutes } from '../lib/split-routes'

const card = (key: string) => ({ key, options: {} })
const modal = (key: string) => ({ key, options: { presentation: 'modal' as const } })
const split = (...routes: Array<ReturnType<typeof card> | ReturnType<typeof modal>>) => {
  const { cards, modals } = splitRoutes(routes)
  return [cards.map(route => route.key), modals.map(route => route.key)]
}

it('takes the modals off the cards', () => {
  expect(split(card('a'), card('b'))).toEqual([['a', 'b'], []])
  expect(split(card('a'), modal('b'), modal('c'))).toEqual([['a'], ['b', 'c']])
})

it('never makes a modal of the first screen, which has nothing under it', () => {
  expect(split(modal('a'))).toEqual([['a'], []])
  expect(split(modal('a'), card('b'))).toEqual([['a', 'b'], []])
  expect(split(modal('a'), modal('b'))).toEqual([['a'], ['b']])
})

it('opens a screen pushed from a modal in it', () => {
  expect(split(card('a'), modal('b'), card('c'))).toEqual([['a'], ['b', 'c']])
})
