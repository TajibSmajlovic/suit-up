import { expect, test } from 'vitest'

import { parsePackage } from './package.ts'

const jacket = {
  id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
  drawing: 'images/black-leather-jacket.png',
  photo: 'images/black-leather-jacket-photo.jpg',
  name: 'Black leather jacket',
  type: 'jacket',
  primaryColor: 'black',
  secondaryColor: null,
  pattern: 'solid',
  material: 'leather',
  warmth: 'medium',
  formality: 3,
  waterproofing: 'partial',
  occasions: ['relax', 'date'],
  needsReview: ['warmth', 'waterproofing'],
}

test('an import keeps the description and the fields marked for review', () => {
  expect(parsePackage({ version: 1, items: [jacket] })).toEqual([
    {
      id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
      drawing: 'images/black-leather-jacket.png',
      photo: 'images/black-leather-jacket-photo.jpg',
      properties: {
        name: 'Black leather jacket',
        type: 'jacket',
        primaryColor: 'black',
        pattern: 'solid',
        material: 'leather',
        warmth: 'medium',
        formality: 3,
        waterproofing: 'partial',
        occasions: ['date', 'relax'],
      },
      unsure: ['warmth', 'waterproofing'],
    },
  ])
})

test('a value that the app does not know is left out and marked, and the rest stays', () => {
  const [item] =
    parsePackage({
      version: 1,
      items: [{ ...jacket, pattern: 'camouflage', occasions: ['work', 'party'], needsReview: 7 }],
    }) ?? []

  expect(item?.properties).toMatchObject({ name: 'Black leather jacket', formality: 3 })
  expect(item?.properties).not.toHaveProperty('pattern')
  expect(item?.properties).not.toHaveProperty('occasions')
  expect(item?.unsure).toEqual(['pattern', 'occasions'])
})

test.for([
  { written: true, read: true },
  { written: false, read: false },
  { written: null, read: undefined },
])('a graphic that is $written in a package is $read', ({ written, read }) => {
  const [item] = parsePackage({ version: 1, items: [{ ...jacket, hasGraphic: written }] }) ?? []

  expect(item?.properties.hasGraphic).toBe(read)
})

test('a jacket can explicitly rule out blazers in a package', () => {
  const [short, unsure] =
    parsePackage({
      version: 1,
      items: [
        { ...jacket, fitsOverBlazer: false },
        { ...jacket, fitsOverBlazer: 'maybe' },
      ],
    }) ?? []

  expect(short?.properties.fitsOverBlazer).toBe(false)
  expect(unsure?.unsure).toContain('fitsOverBlazer')
})

test('spaces in a package do not become a change on the next import', () => {
  const [item] = parsePackage({ version: 1, items: [{ brand: '  Zara ', notes: '   ' }] }) ?? []

  expect(item?.properties).toEqual({ brand: 'Zara' })
})

test('a second color that repeats the first one is left out', () => {
  const [item] = parsePackage({ version: 1, items: [{ ...jacket, secondaryColor: 'black' }] }) ?? []

  expect(item?.properties).not.toHaveProperty('secondaryColor')
})

test('an id counts once, and only when it is an id', () => {
  const items = parsePackage({
    version: 1,
    items: [{ ...jacket, id: 'jacket-1' }, jacket, jacket, { name: 'Without an id' }],
  })

  expect(items?.map(({ id }) => id)).toEqual([undefined, jacket.id, undefined, undefined])
})

test.for([
  ['nothing', undefined],
  ['another version', { version: 2, items: [jacket] }],
  ['no items', { version: 1, items: [] }],
  ['an item that is not one', { version: 1, items: [jacket, 'jacket'] }],
])('%s is not a package', ([, contents]) => {
  expect(parsePackage(contents)).toBeUndefined()
})

test('an import keeps layering details and flags a thickness it cannot read', () => {
  const items = [
    { type: 'sweater', neckline: 'v-neck', bulk: 'thin' },
    { type: 'jacket', layerRoom: 'roomy' },
    { type: 'zip-sweatshirt', zipStyle: 'sport', bulk: 'warm' },
  ]
  expect(parsePackage({ version: 1, items })).toMatchObject([
    { properties: { neckline: 'v-neck', bulk: 'thin' }, unsure: [] },
    { properties: { layerRoom: 'roomy' }, unsure: [] },
    { properties: { zipStyle: 'sport' }, unsure: ['bulk'] },
  ])
})
