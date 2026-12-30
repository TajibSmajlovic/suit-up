import { expect, test } from 'vitest'

import { finishItem, newItemDraft, type ItemDraft } from './item-draft.ts'
import { itemTypes } from './item-types.ts'
import { imageIdSchema, itemIdSchema, wardrobeIdSchema } from './item.ts'

const started = newItemDraft(
  itemIdSchema.parse('3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713'),
  wardrobeIdSchema.parse('9d2b7c64-0f3a-4e51-8a7d-51c3e0b6f824'),
)

const filledIn: ItemDraft = {
  ...started,
  drawingId: imageIdSchema.parse('6a1d3c1e-52b5-4a0e-8f0b-0d9b6a2f7c11'),
  name: '  Camel coat ',
  type: 'coat',
  primaryColor: 'beige',
  warmth: 'warm',
  waterproofing: 'none',
  formality: 4,
  occasions: ['work'],
}

test('a new item is asked for its properties one after another', () => {
  expect(finishItem(started)).toEqual({ missing: 'drawingId' })
  expect(finishItem({ ...filledIn, name: ' ' })).toEqual({ missing: 'name' })
  expect(finishItem({ ...filledIn, occasions: [] })).toEqual({ missing: 'occasions' })
})

test('a finished item is clean, and its texts have no space around them', () => {
  expect(finishItem({ ...filledIn, brand: ' ', notes: 'Dry clean only ' })).toEqual({
    item: {
      ...filledIn,
      name: 'Camel coat',
      pattern: 'solid',
      notes: 'Dry clean only',
      status: 'clean',
    },
  })
})

test('a new primary color can take the place of the old secondary color', () => {
  const result = finishItem({ ...filledIn, primaryColor: 'blue', secondaryColor: 'blue' })

  expect(result).toHaveProperty('item.primaryColor', 'blue')
  expect(result).not.toHaveProperty('item.secondaryColor')
})

test('a property that the type does not have is left out', () => {
  expect(finishItem({ ...filledIn, type: 'belt' })).toEqual({
    item: {
      id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
      wardrobeId: '9d2b7c64-0f3a-4e51-8a7d-51c3e0b6f824',
      drawingId: '6a1d3c1e-52b5-4a0e-8f0b-0d9b6a2f7c11',
      name: 'Camel coat',
      type: 'belt',
      primaryColor: 'beige',
      pattern: 'solid',
      formality: 4,
      occasions: ['work'],
      status: 'clean',
    },
  })
})

test('a property is asked for only when the type has it', () => {
  const { warmth: _warmth, waterproofing: _waterproofing, ...dry } = filledIn

  expect(finishItem({ ...dry, type: 'coat' })).toEqual({ missing: 'warmth' })
  expect(finishItem({ ...dry, type: 'coat', warmth: 'warm' })).toEqual({ missing: 'waterproofing' })
  expect(finishItem({ ...dry, type: 'shirt', warmth: 'warm' })).toHaveProperty('item')
  expect(finishItem({ ...dry, type: 'watch' })).toHaveProperty('item')
})

test.for(itemTypes)('nothing is missing from a filled in %s', (type) => {
  expect(finishItem({ ...filledIn, type })).toHaveProperty('item.type', type)
})

test('a coat or jacket remembers a negative fit answer, and a vest drops it', () => {
  const fitted = { ...filledIn, fitsOverBlazer: false }
  expect(finishItem(fitted)).toHaveProperty('item.fitsOverBlazer', false)
  expect(finishItem({ ...fitted, type: 'jacket' })).toHaveProperty('item.fitsOverBlazer', false)
  expect(finishItem({ ...fitted, type: 'vest' })).not.toHaveProperty('item.fitsOverBlazer')
  expect(finishItem({ ...fitted, fitsOverBlazer: undefined })).not.toHaveProperty(
    'item.fitsOverBlazer',
  )
})

test('only a top can have a graphic, and one without it stores nothing', () => {
  const top: ItemDraft = { ...filledIn, type: 'sweatshirt' }

  expect(finishItem({ ...top, hasGraphic: true })).toMatchObject({ item: { hasGraphic: true } })
  expect(finishItem({ ...top, hasGraphic: false })).not.toHaveProperty('item.hasGraphic')
  expect(finishItem({ ...filledIn, hasGraphic: true })).not.toHaveProperty('item.hasGraphic')
})

test('switching a sweater to a jacket drops its neckline and thickness', () => {
  const result = finishItem({
    ...filledIn,
    type: 'jacket',
    bulk: 'thin',
    neckline: 'v-neck',
    layerRoom: 'roomy',
  })
  expect(result).toEqual({
    item: { ...filledIn, type: 'jacket', name: 'Camel coat', layerRoom: 'roomy' },
  })
})
