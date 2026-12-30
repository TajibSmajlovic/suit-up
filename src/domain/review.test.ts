import { describe, expect, test } from 'vitest'

import type { ItemDraft } from './item-draft.ts'
import { imageIdSchema, itemIdSchema, itemSchema, wardrobeIdSchema, type Item } from './item.ts'
import {
  acceptChanges,
  acceptItem,
  correctItem,
  draftToSave,
  nextStep,
  replaceLostWardrobes,
  sendTo,
  startReview,
  type ImportedItem,
  type Review,
} from './review.ts'

const flat = wardrobeIdSchema.parse('9d2b7c64-0f3a-4e51-8a7d-51c3e0b6f824')
const home = wardrobeIdSchema.parse('1c7e5a90-6b2d-4f38-9e14-a80d3f5b7c26')
const oldDrawing = imageIdSchema.parse('6a1d3c1e-52b5-4a0e-8f0b-0d9b6a2f7c11')
const newDrawing = imageIdSchema.parse('b7e4f0d2-3c58-4d9a-a1f6-2e8c7b905d43')

const trousers: Item = itemSchema.parse({
  id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
  wardrobeId: home,
  drawingId: oldDrawing,
  name: 'Sive hlače',
  type: 'trousers',
  primaryColor: 'gray',
  pattern: 'solid',
  warmth: 'medium',
  formality: 4,
  occasions: ['date', 'work'],
  brand: 'Zara',
  status: 'laundry',
})

const { brand: _brand, ...described } = trousers

/** The same trousers in a package, with these other values. */
const imported = (changes: Partial<ItemDraft> = {}): ImportedItem => ({
  draft: {
    ...described,
    wardrobeId: flat,
    status: 'clean',
    occasions: ['work', 'date'],
    ...changes,
  },
  unsure: [],
})

const otherId = itemIdSchema.parse('e5a1c7f3-8b24-4960-b3d7-5f0c2a9e6b18')
const anotherId = itemIdSchema.parse('c8f1a1de-1d2f-4c1a-9a57-6c7f0f1f2b3c')

test('an item that is already there and did not change is skipped', () => {
  expect(startReview(flat, [imported()], [trousers])).toEqual({
    wardrobeId: flat,
    items: [],
    skipped: 1,
  })
})

test('a changed item shows only what is different, and stays what and where it was', () => {
  const changed = imported({ warmth: 'warm', drawingId: newDrawing, waterproofing: 'full' })
  const [item] = startReview(flat, [changed], [trousers]).items
  if (!item) throw new Error('The item is not in the review.')

  expect(nextStep(item, [trousers])).toEqual({
    kind: 'changed',
    current: trousers,
    differences: ['drawingId', 'warmth'],
  })
  expect(nextStep(acceptItem(item, trousers), [trousers])).toMatchObject({
    kind: 'ready',
    item: {
      id: trousers.id,
      wardrobeId: home,
      status: 'laundry',
      brand: 'Zara',
      warmth: 'warm',
      drawingId: newDrawing,
    },
  })
})

describe('the place on the figure belongs to the drawing', () => {
  const place = { x: 80, y: 268, width: 80, height: 275 }
  const drawn: Item = { ...trousers, figure: place }

  test('it comes with a new drawing, and nothing else changes', () => {
    const item: ImportedItem = {
      draft: {
        id: trousers.id,
        wardrobeId: flat,
        status: 'clean',
        drawingId: newDrawing,
        figure: place,
      },
      unsure: [],
    }

    expect(nextStep(acceptItem(item, trousers), [trousers])).toEqual({
      kind: 'ready',
      item: { ...trousers, drawingId: newDrawing, figure: place },
      unsure: [],
    })
  })

  test('a photo instead of the drawing takes it away', () => {
    const item = imported({ drawingId: newDrawing, figure: undefined })

    expect(nextStep(acceptItem(item, drawn), [drawn])).toEqual({
      kind: 'ready',
      item: { ...trousers, drawingId: newDrawing },
      unsure: [],
    })
  })

  test('the same drawing in another place is a change', () => {
    const moved = imported({ figure: { ...place, y: 270 } })

    expect(startReview(flat, [imported({ figure: { ...place } })], [drawn]).skipped).toBe(1)
    expect(nextStep(moved, [drawn])).toMatchObject({ kind: 'changed', differences: ['figure'] })
  })

  test('deleting an item also discards its placement', () => {
    const accepted = acceptItem(imported({ warmth: 'warm' }), drawn)

    expect(draftToSave(accepted, [])).not.toHaveProperty('figure')
  })
})

describe('while an accepted change waits to be saved', () => {
  const changed = imported({ warmth: 'warm', brand: 'Mango' })
  const accepted = acceptItem(changed, trousers)

  test('unrelated wardrobe edits survive', () => {
    const edited: Item = { ...trousers, drawingId: newDrawing, name: 'Hlače', status: 'clean' }

    expect(nextStep(accepted, [edited])).toMatchObject({
      kind: 'ready',
      item: { drawingId: newDrawing, name: 'Hlače', status: 'clean', warmth: 'warm' },
    })
  })

  test('editing the same property in the wardrobe requires a new decision', () => {
    const edited: Item = { ...trousers, brand: 'Hugo' }

    expect(nextStep(accepted, [edited])).toMatchObject({
      kind: 'changed',
      current: { brand: 'Hugo' },
      differences: ['warmth', 'brand'],
    })
  })

  test('a deleted item needs a new picture to come back', () => {
    expect(nextStep(accepted, [])).toEqual({ kind: 'incomplete', missing: 'drawingId' })
    expect(draftToSave(accepted, [])).toMatchObject({ name: 'Sive hlače', warmth: 'warm' })
  })

  test('a correction can clear an optional field', () => {
    const corrected = itemSchema.parse({ ...described, warmth: 'light' })
    const edited: Item = { ...trousers, name: 'Hlače' }

    expect(nextStep(correctItem(corrected, trousers), [edited])).toEqual({
      kind: 'ready',
      item: { ...corrected, name: 'Hlače' },
      unsure: [],
    })
  })

  test('removing a photo in the review cannot silently remove its replacement', () => {
    const before = { ...trousers, photoId: newDrawing }
    const replacement = imageIdSchema.parse('38408f77-474e-460a-8282-26684ca0d4ba')
    const edited = { ...before, photoId: replacement }
    const removal = correctItem(trousers, before)

    expect(nextStep(removal, [edited])).toMatchObject({
      kind: 'changed',
      differences: ['photoId'],
    })
    expect(nextStep(acceptItem(removal, edited), [edited])).toEqual({
      kind: 'ready',
      item: trousers,
      unsure: [],
    })
  })
})

const tShirt: Item = itemSchema.parse({
  ...described,
  type: 't-shirt',
  name: 'Majica',
  warmth: 'light',
})
const printed: Item = { ...tShirt, hasGraphic: true }

/** An update can name only what changes. */
const updateOf = ({ id }: Item, changes: Partial<ItemDraft>): ImportedItem => ({
  draft: { id, wardrobeId: flat, status: 'clean', ...changes },
  unsure: [],
})

describe('text or a picture on the front', () => {
  test.for([
    { was: tShirt, changes: { hasGraphic: true }, becomes: printed },
    { was: printed, changes: { hasGraphic: false }, becomes: tShirt },
    { was: printed, changes: { name: 'Bijela' }, becomes: { ...printed, name: 'Bijela' } },
  ])('is changed by $changes, and only by that', ({ was, changes, becomes }) => {
    const accepted = acceptItem(updateOf(was, changes), was)

    expect(nextStep(accepted, [was])).toEqual({ kind: 'ready', item: becomes, unsure: [] })
  })

  test.for([
    { owned: tShirt, hasGraphic: true, isDifferent: true },
    { owned: printed, hasGraphic: false, isDifferent: true },
    { owned: tShirt, hasGraphic: false, isDifferent: false },
    { owned: printed, hasGraphic: true, isDifferent: false },
    { owned: trousers, hasGraphic: true, isDifferent: false },
  ])('$hasGraphic for $owned.name, $owned.hasGraphic: $isDifferent', (example) => {
    const { owned, hasGraphic, isDifferent } = example

    const { items } = startReview(flat, [updateOf(owned, { hasGraphic })], [owned])

    expect(items).toHaveLength(isDifferent ? 1 : 0)
  })
})

test('all changes can be taken at once, and what may be another item still asks', () => {
  const shirt: Item = itemSchema.parse({ ...described, id: anotherId, name: 'Plave hlače' })
  const owned = [trousers, shirt]
  const review = startReview(
    flat,
    [
      imported({ warmth: 'warm' }),
      imported({ id: anotherId, name: 'Plave hlače', formality: 3 }),
      imported({ id: otherId, name: 'sive HLACE' }),
    ],
    owned,
  )

  const { items } = acceptChanges(review, owned)

  expect(items.map((item) => nextStep(item, owned))).toMatchObject([
    { kind: 'ready', item: { id: trousers.id, warmth: 'warm', wardrobeId: home, brand: 'Zara' } },
    { kind: 'ready', item: { id: anotherId, formality: 3 } },
    { kind: 'alike', current: { id: trousers.id } },
  ])
})

test('an item that came back with a backup is compared first', () => {
  const [item] = startReview(flat, [imported({ warmth: 'warm' })], []).items
  if (!item) throw new Error('The item is not in the review.')

  expect(nextStep(item, []).kind).toBe('ready')
  expect(nextStep(item, [trousers])).toMatchObject({ kind: 'changed', differences: ['warmth'] })
})

test.for([
  { name: 'sive vunene HLACE', isAlike: true },
  { name: 'Hlače', isAlike: true },
  { name: 'Karirane hlače', isAlike: false },
  { name: 'Sive hlače', primaryColor: 'navy', isAlike: false },
  { name: 'Sive hlače', type: 'jeans', isAlike: false },
] as const)('$name $primaryColor $type may be the gray trousers: $isAlike', (example) => {
  const { isAlike, ...changes } = example
  const [item] = startReview(flat, [imported({ id: otherId, ...changes })], [trousers]).items
  if (!item) throw new Error('The item is not in the review.')

  expect(nextStep(item, [trousers]).kind).toBe(isAlike ? 'alike' : 'ready')
  expect(nextStep(acceptItem(item, trousers), [trousers])).toMatchObject({
    kind: 'ready',
    item: { id: otherId, wardrobeId: flat },
  })
})

test('items that need an answer come first', () => {
  const clear = imported({ id: otherId, name: 'Clear' })
  const unsure = { ...imported({ name: 'Unsure' }), unsure: ['warmth'] as const }
  const incomplete = imported({ name: 'Incomplete', occasions: [] })

  const { items } = startReview(flat, [clear, unsure, incomplete], [])

  expect(items.map(({ draft }) => draft.name)).toEqual(['Unsure', 'Incomplete', 'Clear'])
  expect(items.map((item) => nextStep(item, []))).toMatchObject([
    { kind: 'ready', unsure: ['warmth'] },
    { kind: 'incomplete', missing: 'occasions' },
    { kind: 'ready', unsure: [] },
  ])
})

test('nobody is asked about a property that the type does not have', () => {
  const belt = {
    ...imported({ type: 'belt' }),
    unsure: ['waterproofing', 'warmth', 'name'] as const,
  }

  expect(nextStep(belt, [])).toMatchObject({ kind: 'ready', unsure: ['name'] })
})

test('another wardrobe takes the new items, and no others', () => {
  const work = wardrobeIdSchema.parse('d4f8b2a6-1e93-4c7d-8b50-7a6c9e3f0d15')
  const owned = { ...trousers, wardrobeId: flat }
  const review: Review = {
    wardrobeId: flat,
    skipped: 0,
    items: [
      imported({ id: otherId, name: 'New' }),
      imported({
        id: anotherId,
        name: 'Sent home',
        wardrobeId: home,
      }),
      imported({ name: 'Owned' }),
    ],
  }

  const { wardrobeId, items } = sendTo(work, review, [owned])

  expect(wardrobeId).toBe(work)
  expect(items.map(({ draft }) => [draft.name, draft.wardrobeId])).toEqual([
    ['New', work],
    ['Sent home', home],
    ['Owned', flat],
  ])
})

test('what was on its way to a deleted wardrobe goes to the open one', () => {
  const deleted = wardrobeIdSchema.parse('d4f8b2a6-1e93-4c7d-8b50-7a6c9e3f0d15')
  const review: Review = {
    wardrobeId: deleted,
    skipped: 0,
    items: [
      imported({ id: otherId, name: 'New', wardrobeId: deleted }),
      imported({ id: anotherId, name: 'Sent home', wardrobeId: home }),
    ],
  }
  const wardrobes = [
    { id: flat, name: 'Flat' },
    { id: home, name: 'Home' },
  ]

  const { wardrobeId, items } = replaceLostWardrobes(review, wardrobes, flat)

  expect(wardrobeId).toBe(flat)
  expect(items.map(({ draft }) => [draft.name, draft.wardrobeId])).toEqual([
    ['New', flat],
    ['Sent home', home],
  ])
})
