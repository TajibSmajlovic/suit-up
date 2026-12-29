import { expect, test } from 'vitest'

import { parseAnswer, parsePackage } from './package.ts'

const jacket = {
  id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
  drawing: 'images/black-leather-jacket.png',
  photo: 'images/black-leather-jacket-photo.jpg',
  name: 'Crna kožna jakna',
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

test('a package tells what it knows about every item, and what the AI was not sure of', () => {
  expect(parsePackage({ version: 1, items: [jacket] })).toEqual([
    {
      id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
      drawing: 'images/black-leather-jacket.png',
      photo: 'images/black-leather-jacket-photo.jpg',
      properties: {
        name: 'Crna kožna jakna',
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

  expect(item?.properties).toMatchObject({ name: 'Crna kožna jakna', formality: 3 })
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

test('the properties are found in the whole answer of an AI', () => {
  const answer = `Evo svojstava:

\`\`\`json
{
  "name": "Plava košulja",
  "type": "shirt",
  "primaryColor": "blue",
  "secondaryColor": "blue",
  "occasions": ["work"],
  "needsReview": ["material"]
}
\`\`\`

Now the drawing {as you asked}.`

  expect(parseAnswer(answer)).toEqual({
    properties: {
      name: 'Plava košulja',
      type: 'shirt',
      primaryColor: 'blue',
      occasions: ['work'],
    },
    unsure: ['material'],
  })
})

test.for(['', 'Plava košulja', '{ "name": "Plava', '{ "title": "Plava košulja" }', '[1]'])(
  '%j is not an answer',
  (text) => {
    expect(parseAnswer(text)).toBeUndefined()
  },
)
