import { expect, test } from 'vitest'

import { itemSchema } from './item.ts'

const shared = {
  id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
  wardrobeId: '9d2b7c64-0f3a-4e51-8a7d-51c3e0b6f824',
  drawingId: '6a1d3c1e-52b5-4a0e-8f0b-0d9b6a2f7c11',
  name: 'Item',
  primaryColor: 'brown',
  pattern: 'solid',
  formality: 3,
  occasions: ['work'],
  status: 'clean',
}

test.for([
  { needs: 'nothing about the weather', item: { type: 'belt' }, valid: true },
  { needs: 'no warmth', item: { type: 'belt', warmth: 'light' }, valid: false },
  { needs: 'warmth', item: { type: 'shirt', warmth: 'light' }, valid: true },
  { needs: 'warmth', item: { type: 'shirt' }, valid: false },
  {
    needs: 'warmth and waterproofing',
    item: { type: 'coat', warmth: 'warm', waterproofing: 'partial' },
    valid: true,
  },
  { needs: 'warmth and waterproofing', item: { type: 'coat', warmth: 'warm' }, valid: false },
])('a $item.type needs $needs: valid is $valid', ({ item, valid }) => {
  expect(itemSchema.safeParse({ ...shared, ...item }).success).toBe(valid)
})

test('an older record with a graphic on a belt stays readable without the graphic', () => {
  const belt = itemSchema.parse({ ...shared, type: 'belt', hasGraphic: true })

  expect(belt).toEqual({ ...shared, type: 'belt' })
})
