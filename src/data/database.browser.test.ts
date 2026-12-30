import { deleteDB, openDB } from 'idb'
import { expect, test } from 'vitest'

import { imageIdSchema, itemSchema } from '@/domain/item.ts'
import { wardrobeSchema } from '@/domain/wardrobe.ts'
import { wornOutfitSchema } from '@/domain/worn.ts'

import { openDatabase } from './database.ts'
import { readImage, readItems, storeItems } from './items.ts'
import { readWardrobes, storeWardrobe } from './wardrobes.ts'
import { readWorn } from './worn.ts'

const DATABASE = 'suitup-test'

/** Exactly what version 1 wrote. Never edit it: it stands for data that is already on the phone. */
const WARDROBE_FROM_VERSION_1 = { id: '9d2b7c64-0f3a-4e51-8a7d-51c3e0b6f824', name: 'Stan' }
const ITEM_FROM_VERSION_1 = {
  id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
  wardrobeId: '9d2b7c64-0f3a-4e51-8a7d-51c3e0b6f824',
  drawingId: '6a1d3c1e-52b5-4a0e-8f0b-0d9b6a2f7c11',
  name: 'Camel coat',
  type: 'coat',
  primaryColor: 'beige',
  pattern: 'solid',
  material: 'wool',
  warmth: 'warm',
  waterproofing: 'none',
  formality: 4,
  occasions: ['work', 'date'],
  status: 'stored',
}

/** Exactly what version 2 wrote. Never edit it either. */
const WORN_FROM_VERSION_2 = {
  day: '2026-12-28',
  occasion: 'work',
  pieces: {
    outer: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
    base: '0b7f4f0e-6f0c-4c53-9d0e-5f1f3a1c2d11',
    bottom: '1c8a5b1f-7a1d-4d64-8e1f-6a2a4b2d3e22',
    footwear: '2d9b6c2a-8b2e-4e75-9f2a-7b3b5c3e4f33',
  },
  accessories: ['4e0c7d3b-9c3f-4f86-8a3b-8c4c6d4f5a44'],
}
const MORE_WORN_FROM_VERSION_2 = [
  {
    day: '2026-12-28',
    occasion: 'date',
    pieces: { base: '0b7f4f0e-6f0c-4c53-9d0e-5f1f3a1c2d11' },
    accessories: [],
  },
  { ...WORN_FROM_VERSION_2, day: '2026-12-27', accessories: [] },
]

/** Exactly what version 3 wrote. */
const WORN_FROM_VERSION_3 = { ...WORN_FROM_VERSION_2, part: 'night' }

async function saveWithVersion1(): Promise<void> {
  const old = await openDB(DATABASE, 1, {
    upgrade(database) {
      database.createObjectStore('items', { keyPath: 'id' })
      database.createObjectStore('images')
      database.createObjectStore('wardrobes', { keyPath: 'id' })
    },
  })
  await old.put('wardrobes', WARDROBE_FROM_VERSION_1)
  await old.put('items', ITEM_FROM_VERSION_1)
  await old.put('images', new Blob(['drawing']), ITEM_FROM_VERSION_1.drawingId)
  old.close()
}

async function readShape() {
  const database = await openDatabase(DATABASE)
  const stores = Array.from(database.objectStoreNames, (name) => {
    const { keyPath, indexNames } = database.transaction(name).store
    return { name, keyPath, indexes: Array.from(indexNames) }
  })
  database.close()

  return stores
}

test('a wardrobe saved by version 1 opens in the current version', async () => {
  await saveWithVersion1()

  const current = await openDatabase(DATABASE)
  const [coat] = await readItems(current)

  expect(coat).toMatchObject({ name: 'Camel coat', type: 'coat', status: 'stored' })
  expect(await readWardrobes(current)).toEqual([{ id: coat?.wardrobeId, name: 'Stan' }])

  const drawing = await readImage(current, imageIdSchema.parse(ITEM_FROM_VERSION_1.drawingId))
  expect(await drawing?.text()).toBe('drawing')

  current.close()
})

test('a history saved by version 2 opens in the current version', async () => {
  const old = await openDB(DATABASE, 2, {
    upgrade(database) {
      database.createObjectStore('items', { keyPath: 'id' })
      database.createObjectStore('images')
      database.createObjectStore('wardrobes', { keyPath: 'id' })
      database.createObjectStore('worn', { keyPath: ['day', 'occasion'] })
    },
  })
  const saved = [WORN_FROM_VERSION_2, ...MORE_WORN_FROM_VERSION_2]
  await Promise.all(saved.map((outfit) => old.put('worn', outfit)))
  old.close()

  const current = await openDatabase(DATABASE)

  // All of it is there, and counts for the day.
  const worn = await readWorn(current)
  expect(worn.map(({ part }) => part)).toEqual(['day', 'day', 'day'])
  expect(worn).toEqual(
    expect.arrayContaining(saved.map((outfit) => expect.objectContaining(outfit))),
  )

  current.close()
})

test('one day can have the same occasion by day and at night', async () => {
  const database = await openDatabase(DATABASE)
  const byDay = { ...WORN_FROM_VERSION_3, part: 'day' }
  await Promise.all(
    [WORN_FROM_VERSION_3, byDay].map((outfit) =>
      database.put('worn', wornOutfitSchema.parse(outfit)),
    ),
  )

  expect(await readWorn(database)).toEqual([byDay, WORN_FROM_VERSION_3])

  database.close()
})

test('an upgraded wardrobe has the same shape as a new one', async () => {
  const newShape = await readShape()
  await deleteDB(DATABASE)

  await saveWithVersion1()

  expect(await readShape()).toEqual(newShape)
})

test('items are stored all together with their drawings, or not at all', async () => {
  const database = await openDatabase(DATABASE)
  const coat = itemSchema.parse(ITEM_FROM_VERSION_1)
  const cannotBeStored = {
    ...coat,
    id: 'c8f1a1de-1d2f-4c1a-9a57-6c7f0f1f2b3c',
    notes: () => 'a function',
  }
  const drawing = new Map([[coat.drawingId, new Blob(['drawing'])]])
  await storeWardrobe(database, wardrobeSchema.parse(WARDROBE_FROM_VERSION_1))

  // @ts-expect-error A function is not a note, and IndexedDB refuses to store it.
  await expect(storeItems(database, [coat, cannotBeStored], drawing)).rejects.toThrow(
    'could not be cloned',
  )
  expect(await readItems(database)).toEqual([])
  expect(await database.count('images')).toBe(0)

  await storeItems(database, [coat], drawing)
  expect(await database.count('images')).toBe(1)

  database.close()
})

test('an open app makes room when a newer version upgrades the database', async () => {
  let closed = false
  await openDatabase(DATABASE, () => {
    closed = true
  })

  const newer = await openDB(DATABASE, 1000)

  expect(newer.version).toBe(1000)
  expect(closed).toBe(true)

  newer.close()
})
