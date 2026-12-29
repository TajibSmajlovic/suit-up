import { expect, test } from 'vitest'

import type { ItemId } from '@/domain/item.ts'
import { itemIdSchema } from '@/domain/item.ts'

import { reelOf, type Turn } from './reel.ts'

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const

const idOf = (letter: (typeof LETTERS)[number]): ItemId =>
  itemIdSchema.parse(`00000000-0000-4000-a000-00000000000${LETTERS.indexOf(letter)}`)

const clothes = LETTERS.map((name) => ({ name, id: idOf(name) }))

function namesOnReel(chosen: (typeof LETTERS)[number], count: number, turn?: Turn) {
  const cells = reelOf(clothes.slice(0, count), { name: chosen, id: idOf(chosen) }, turn)

  return cells.map(({ position, piece }) => `${position} ${piece.name}`)
}

test('a rail that stands still has two neighbors on each side, and goes round at its ends', () => {
  expect(namesOnReel('C', 5)).toEqual(['-2 A', '-1 B', '0 C', '1 D', '2 E'])
  expect(namesOnReel('A', 5)).toEqual(['-2 D', '-1 E', '0 A', '1 B', '2 C'])
  expect(namesOnReel('E', 5)).toEqual(['-2 C', '-1 D', '0 E', '1 A', '2 B'])
})

test('a turn starts at the piece from before, between its own neighbors', () => {
  expect(namesOnReel('C', 5, { from: idOf('A'), steps: 6 })).toEqual([
    '-2 A',
    '-1 B',
    '0 C',
    '1 D',
    '2 E',
    '3 A',
    '4 D',
    '5 E',
    '6 A',
    '7 B',
    '8 C',
  ])
})

test('without a piece from before, everything leads to the chosen one', () => {
  expect(namesOnReel('B', 3, { from: undefined, steps: 4 })).toEqual([
    '-2 C',
    '-1 A',
    '0 B',
    '1 C',
    '2 A',
    '3 B',
    '4 C',
    '5 A',
    '6 B',
  ])
})

test('the only piece of its kind has nothing beside it', () => {
  expect(namesOnReel('A', 1, { from: idOf('A'), steps: 6 })).toEqual(['0 A'])
})
