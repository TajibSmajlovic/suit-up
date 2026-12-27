import { expect, test } from 'vitest'

import { itemSchema, type Item } from './item.ts'
import { groupBySection } from './wardrobe.ts'

test('items are listed head to toe, and sections without items are left out', () => {
  const sneakers = item({
    name: 'Sneakers',
    type: 'sneakers',
    warmth: 'light',
    waterproofing: 'none',
  })
  const shirt = item({ name: 'Shirt', type: 'shirt', warmth: 'light' })
  const halfZip = item({ name: 'Half-zip', type: 'half-zip', warmth: 'medium' })
  const watch = item({ name: 'Watch', type: 'watch' })

  const sections = groupBySection([watch, sneakers, shirt, halfZip]).map(({ section, items }) => ({
    section,
    names: items.map(({ name }) => name),
  }))

  expect(sections).toEqual([
    { section: 'tops', names: ['Shirt', 'Half-zip'] },
    { section: 'footwear', names: ['Sneakers'] },
    { section: 'accessories', names: ['Watch'] },
  ])
})

function item(properties: Record<string, unknown>): Item {
  return itemSchema.parse({
    id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
    drawingId: '6a1d3c1e-52b5-4a0e-8f0b-0d9b6a2f7c11',
    primaryColor: 'navy',
    pattern: 'solid',
    formality: 3,
    occasions: ['work'],
    status: 'clean',
    ...properties,
  })
}
