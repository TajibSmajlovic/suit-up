import { expect, test } from 'vitest'

import type { MainSlot } from '@/domain/item-types.ts'

import { figureHeightIn, moveToFigure, placeRails, RAIL_HEIGHTS, sizeOnRail } from './stage.ts'

test('the figure fills the room below the button for the day, for as long as the names fit beside it', () => {
  expect(figureHeightIn(440, 584)).toBe(550)
  expect(figureHeightIn(440, 900)).toBe(figureHeightIn(440, 800))
  // On a small screen the page scrolls instead.
  expect(figureHeightIn(384, 420)).toBeGreaterThan(420)
})

/** The free room above each rail, and below the last one. */
function gapsOf(slots: readonly MainSlot[], figureHeight?: number): number[] {
  const { height, tops } = placeRails(slots, figureHeight)
  const starts = [...slots.map((slot) => tops[slot] ?? 0), height]
  const ends = [0, ...slots.map((slot) => (tops[slot] ?? 0) + RAIL_HEIGHTS[slot])]

  return starts.map((start, index) => start - (ends[index] ?? 0))
}

test('the rails share the place of the figure evenly, and take less room without it', () => {
  const three = ['base', 'bottom', 'footwear'] as const

  const [gap = 0, ...others] = gapsOf(three, 488)
  expect(gap).toBeGreaterThan(0)
  for (const other of others) expect(other).toBeCloseTo(gap)

  expect(placeRails(three, 488).height).toBe(488)
  expect(placeRails(three, undefined).height).toBeLessThan(488)
  expect(Math.min(...gapsOf(three))).toBeGreaterThan(0)
})

test('a piece fits into its rail in its own shape', () => {
  const coat = { x: 30, y: 80, width: 180, height: 360 }
  const shoes = { x: 60, y: 540, width: 120, height: 40 }

  const [coatSize, shoesSize] = [sizeOnRail('outer', coat), sizeOnRail('footwear', shoes)]

  expect(coatSize.height).toBe(RAIL_HEIGHTS.outer)
  expect(coatSize.width / coatSize.height).toBeCloseTo(0.5)
  expect(shoesSize.height).toBeLessThan(RAIL_HEIGHTS.footwear)
  expect(shoesSize.width / shoesSize.height).toBeCloseTo(3)
})

test('a piece goes from its rail to its place on the figure', () => {
  const coat = { x: 30, y: 75, width: 180, height: 300 }
  const { x, y, scale } = moveToFigure({ slot: 'outer', top: 10 }, coat, 488)

  expect(x).toBe(0)
  // Its middle is at 225 of 600 units, so 183 px from the top. On the rail it is at 58.
  expect(y).toBeCloseTo(125)
  expect(scale).toBeCloseTo(244 / 96)
})
