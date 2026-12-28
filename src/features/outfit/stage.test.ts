import { expect, test } from 'vitest'

import { moveToFigure, placeRails, sizeOnRail } from './stage.ts'

test('five rails fill the place of the figure', () => {
  const { height, tops } = placeRails(['outer', 'middle', 'base', 'bottom', 'footwear'], true)

  expect(height).toBe(488)
  expect(tops.outer).toBeCloseTo(5.33)
  expect(tops.footwear).toBeCloseTo(410.67)
})

test('without the figure, three rails take only the room they need', () => {
  expect(placeRails(['base', 'bottom', 'footwear'], false)).toEqual({
    height: 304,
    tops: { base: 8, bottom: 104, footwear: 224 },
  })
})

test('a piece fits into its rail in its own shape', () => {
  const coat = { x: 30, y: 80, width: 180, height: 360 }
  const shoes = { x: 60, y: 540, width: 120, height: 40 }

  expect(sizeOnRail('outer', coat)).toEqual({ width: 48, height: 96 })
  expect(sizeOnRail('footwear', shoes)).toEqual({ width: 120, height: 40 })
  expect(sizeOnRail('outer', undefined)).toEqual({ width: 120, height: 96 })
})

test('a piece goes from its rail to its place on the figure', () => {
  const coat = { x: 30, y: 75, width: 180, height: 300 }
  const { x, y, scale } = moveToFigure('outer', 10, coat)

  expect(x).toBe(0)
  // Its middle is at 225 of 600 units, so 183 px from the top. On the rail it is at 58.
  expect(y).toBeCloseTo(125)
  expect(scale).toBeCloseTo(244 / 96)
})
