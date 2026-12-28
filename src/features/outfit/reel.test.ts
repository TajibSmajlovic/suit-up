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

test('a rail that stands still has a neighbor on each side, and goes round at its ends', () => {
  expect(namesOnReel('C', 5)).toEqual(['-1 B', '0 C', '1 D'])
  expect(namesOnReel('A', 5)).toEqual(['-1 E', '0 A', '1 B'])
  expect(namesOnReel('E', 5)).toEqual(['-1 D', '0 E', '1 A'])
})

test('a turn starts at the piece from before, between its own neighbors', () => {
  expect(namesOnReel('C', 5, { from: idOf('A'), steps: 6 })).toEqual([
    '-7 E',
    '-6 A',
    '-5 B',
    '-4 C',
    '-3 E',
    '-2 A',
    '-1 B',
    '0 C',
    '1 D',
  ])
})

test('without a piece from before, everything leads to the chosen one', () => {
  expect(namesOnReel('B', 3, { from: undefined, steps: 4 })).toEqual([
    '-5 C',
    '-4 A',
    '-3 B',
    '-2 C',
    '-1 A',
    '0 B',
    '1 C',
  ])
})

test('the only piece of its kind has nothing beside it', () => {
  expect(namesOnReel('A', 1, { from: idOf('A'), steps: 6 })).toEqual(['0 A'])
})
