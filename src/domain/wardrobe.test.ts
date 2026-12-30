import { expect, test } from 'vitest'

import { itemSchema, type Item } from './item.ts'
import {
  filterItems,
  findChosen,
  groupBySection,
  toggle,
  wardrobeFiltersSchema,
  wardrobesSchema,
  type WardrobeFilters,
} from './wardrobe.ts'

test('the wardrobe chosen last is open, or the first one when it is gone', () => {
  const [flat, home] = [
    { id: '9d2b7c64-0f3a-4e51-8a7d-51c3e0b6f824', name: 'City flat' },
    { id: '1c7e5a90-6b2d-4f38-9e14-a80d3f5b7c26', name: 'Family home' },
  ]
  const wardrobes = wardrobesSchema.parse([flat, home])

  expect(findChosen(wardrobes, home.id)).toEqual(home)
  expect(findChosen(wardrobes, 'c8f1a1de-1d2f-4c1a-9a57-6c7f0f1f2b3c')).toEqual(flat)
  expect(findChosen(wardrobes, null)).toEqual(flat)
})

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

test('in a section the same types stand together, by name', () => {
  const names = ['White', 'blue', 'Gray'].map((name) =>
    item({ name, type: 'shirt', warmth: 'light' }),
  )
  const tShirt = item({ name: 'Yellow', type: 't-shirt', warmth: 'light' })

  const [tops] = groupBySection([...names, tShirt])

  expect(tops?.items.map(({ name }) => name)).toEqual(['Yellow', 'blue', 'Gray', 'White'])
})

const wardrobe = [
  item({ name: 'Navy belt', type: 'belt', primaryColor: 'navy', occasions: ['work'] }),
  item({ name: 'Black belt', type: 'belt', primaryColor: 'black', status: 'stored' }),
  item({
    name: 'White bag with navy stripes',
    type: 'bag',
    primaryColor: 'white',
    secondaryColor: 'navy',
    occasions: ['relax', 'date'],
    status: 'laundry',
  }),
]

test.for<{ filters: WardrobeFilters; names: string[] }>([
  { filters: {}, names: ['Navy belt', 'Black belt', 'White bag with navy stripes'] },
  { filters: { occasion: 'date' }, names: ['White bag with navy stripes'] },
  { filters: { colors: ['navy'] }, names: ['Navy belt', 'White bag with navy stripes'] },
  {
    filters: { colors: ['navy', 'black'] },
    names: ['Navy belt', 'Black belt', 'White bag with navy stripes'],
  },
  {
    filters: { statuses: ['laundry', 'stored'] },
    names: ['Black belt', 'White bag with navy stripes'],
  },
  { filters: { occasion: 'work', colors: ['navy'], statuses: ['clean'] }, names: ['Navy belt'] },
])('$filters leaves $names', ({ filters, names }) => {
  expect(filterItems(wardrobe, filters).map(({ name }) => name)).toEqual(names)
})

test('a filter without any value left is no filter', () => {
  expect(toggle(undefined, 'navy')).toEqual(['navy'])
  expect(toggle(['navy'], 'black')).toEqual(['navy', 'black'])
  expect(toggle(['navy', 'black'], 'navy')).toEqual(['black'])
  expect(toggle(['black'], 'black')).toBeUndefined()
})

test('a filter that the app does not know is ignored', () => {
  expect(wardrobeFiltersSchema.parse({ occasion: 'wedding', colors: ['navy'] })).toEqual({
    colors: ['navy'],
  })
})

function item(properties: Record<string, unknown>): Item {
  return itemSchema.parse({
    id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
    wardrobeId: '9d2b7c64-0f3a-4e51-8a7d-51c3e0b6f824',
    drawingId: '6a1d3c1e-52b5-4a0e-8f0b-0d9b6a2f7c11',
    primaryColor: 'navy',
    pattern: 'solid',
    formality: 3,
    occasions: ['work'],
    status: 'clean',
    ...properties,
  })
}
