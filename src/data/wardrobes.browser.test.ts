import { deleteDB } from 'idb'
import { afterEach, beforeEach, expect, test } from 'vitest'

import { itemIdSchema, wardrobeIdSchema, type ItemId } from '@/domain/item.ts'
import { wardrobeSchema } from '@/domain/wardrobe.ts'

import { openDatabase, type AppDatabase } from './database.ts'
import { readItems, storeItems } from './items.ts'
import { MOCK_ITEMS } from './mock/mock-items.ts'
import { storeMockItems } from './mock/mock-wardrobe.ts'
import { deleteWardrobe, moveItems, readWardrobes, storeWardrobe } from './wardrobes.ts'

const DATABASE = 'suitup-wardrobes'

let database: AppDatabase

beforeEach(async () => {
  database = await openDatabase(DATABASE)
})

afterEach(async () => {
  database.close()
  await deleteDB(DATABASE)
})

test('a new phone starts with one wardrobe', async () => {
  expect(await readWardrobes(database)).toEqual([{ id: expect.any(String), name: 'My wardrobe' }])
})

test('several items move at once, and the others stay', async () => {
  await storeMockItems(database, MOCK_ITEMS)
  const home = await findWardrobe('Family home')

  await moveItems(database, {
    itemIds: await idsOf('Gray blazer', 'Wool hat'),
    to: home.id,
  })

  expect(await countItems()).toEqual({ 'City flat': 13, 'Family home': 7 })
})

test('a deleted wardrobe leaves its items to another one, and saving it with them undoes it', async () => {
  await storeMockItems(database, MOCK_ITEMS)
  const [flat, home] = [await findWardrobe('City flat'), await findWardrobe('Family home')]

  const movedIds = await deleteWardrobe(database, { id: home.id, moveItemsTo: flat.id })
  expect(await countItems()).toEqual({ 'City flat': 20 })

  await storeWardrobe(database, home, movedIds)
  expect(await countItems()).toEqual({ 'City flat': 15, 'Family home': 5 })
})

test('an item never ends up in a wardrobe that does not exist', async () => {
  await storeMockItems(database, MOCK_ITEMS)
  const flat = await findWardrobe('City flat')
  const gone = wardrobeIdSchema.parse('9d2b7c64-0f3a-4e51-8a7d-51c3e0b6f824')
  const [item] = await readItems(database)
  if (!item) throw new Error('The wardrobe is empty.')

  await expect(storeItems(database, [{ ...item, wardrobeId: gone }])).rejects.toThrow(
    'does not exist',
  )
  await expect(moveItems(database, { itemIds: [item.id], to: gone })).rejects.toThrow(
    'does not exist',
  )
  await expect(deleteWardrobe(database, { id: flat.id, moveItemsTo: gone })).rejects.toThrow(
    'does not exist',
  )
  await expect(deleteWardrobe(database, { id: flat.id, moveItemsTo: flat.id })).rejects.toThrow(
    'cannot take its own items',
  )

  expect(await countItems()).toEqual({ 'City flat': 15, 'Family home': 5 })
})

test('an item that was deleted meanwhile stays deleted', async () => {
  await storeMockItems(database, MOCK_ITEMS)
  const home = await findWardrobe('Family home')
  const deletedId = itemIdSchema.parse('3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713')

  await moveItems(database, { itemIds: [deletedId], to: home.id })

  expect(await countItems()).toEqual({ 'City flat': 15, 'Family home': 5 })
})

async function findWardrobe(name: string) {
  const wardrobes = await readWardrobes(database)

  return wardrobeSchema.parse(wardrobes.find((wardrobe) => wardrobe.name === name))
}

async function idsOf(...names: string[]): Promise<ItemId[]> {
  const items = await readItems(database)

  return items.filter(({ name }) => names.includes(name)).map(({ id }) => id)
}

/** The number of items by the name of their wardrobe. */
async function countItems(): Promise<Record<string, number>> {
  const items = await readItems(database)
  const wardrobes = await readWardrobes(database)

  return Object.fromEntries(
    wardrobes.map(({ id, name }) => [
      name,
      items.filter(({ wardrobeId }) => wardrobeId === id).length,
    ]),
  )
}
