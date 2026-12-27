import { deleteDB } from 'idb'
import { afterEach, beforeEach, expect, test } from 'vitest'

import { imageIdSchema, itemSchema, type Item } from '@/domain/item.ts'

import { openDatabase, type KlozetDatabase } from './database.ts'
import { deleteItem, readImage, readItems, storeItem } from './wardrobe.ts'

const DATABASE = 'klozet-test'

const belt = itemSchema.parse({
  id: '3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713',
  drawingId: '6a1d3c1e-52b5-4a0e-8f0b-0d9b6a2f7c11',
  photoId: '0b9a4d4c-3b0e-4f0e-9f38-5a55f1a3f0d2',
  name: 'Belt',
  type: 'belt',
  primaryColor: 'brown',
  pattern: 'solid',
  formality: 3,
  occasions: ['work'],
  status: 'clean',
})

let database: KlozetDatabase

beforeEach(async () => {
  database = await openDatabase(DATABASE)
  await storeItem(database, belt, picturesOf(belt))
})

afterEach(async () => {
  database.close()
  await deleteDB(DATABASE)
})

test('changing a property keeps the pictures', async () => {
  await storeItem(database, { ...belt, status: 'laundry' })

  expect(await readItems(database)).toEqual([{ ...belt, status: 'laundry' }])
  expect(await (await readImage(database, belt.drawingId)).text()).toBe(belt.drawingId)
})

test('a replaced or removed picture leaves nothing behind', async () => {
  const { photoId: _photoId, ...withoutPhoto } = belt
  const newDrawingId = imageIdSchema.parse('c8f1a1de-1d2f-4c1a-9a57-6c7f0f1f2b3c')
  const changed = { ...withoutPhoto, drawingId: newDrawingId }

  await storeItem(database, changed, picturesOf(changed))

  expect(await database.getAllKeys('images')).toEqual([newDrawingId])
})

test('a deleted item takes its pictures along, and storing them again undoes it', async () => {
  const pictures = await deleteItem(database, belt)

  expect(await readItems(database)).toEqual([])
  expect(await database.count('images')).toBe(0)

  await storeItem(database, belt, pictures)

  expect(await readItems(database)).toEqual([belt])
  expect(await (await readImage(database, belt.drawingId)).text()).toBe(belt.drawingId)
})

function picturesOf({ drawingId, photoId }: Item) {
  return new Map([drawingId, photoId].flatMap((id) => (id ? [[id, new Blob([id])]] : [])))
}
