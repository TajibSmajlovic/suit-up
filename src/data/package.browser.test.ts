import { strToU8, zipSync } from 'fflate'
import { afterEach, beforeEach, expect, test } from 'vitest'

import { nextStep } from '@/domain/review.ts'

import { openDatabase, type AppDatabase } from './database.ts'
import { readItems, storeItems } from './items.ts'
import { MOCK_ITEMS } from './mock/mock-items.ts'
import { createMockPackage } from './mock/mock-package.ts'
import { mockDrawing, storeMockItems } from './mock/mock-wardrobe.ts'
import { readPackage } from './package.ts'
import { looksSame, shrinkPicture } from './picture-file.ts'
import { readWardrobes } from './wardrobes.ts'

const DATABASE = 'suitup-test'

let database: AppDatabase

beforeEach(async () => {
  database = await openDatabase(DATABASE)
})

afterEach(() => database.close())

test('a package is compared with the clothes that are already there', async () => {
  await storeMockItems(database, MOCK_ITEMS)

  const review = await openMockPackage()

  expect(review.skipped).toBe(28)
  expect(await describeSteps(review.items)).toEqual({
    'Camel coat': ['changed', ['warmth', 'occasions']],
    'Navy umbrella': ['changed', ['secondaryColor', 'material']],
    'Light blue cotton shirt': ['alike', 'Light blue shirt'],
    'White shirt': ['ready', []],
    'Black T-shirt': ['ready', []],
    'Beige trousers': ['ready', []],
    'Black leather jacket': ['ready', ['warmth', 'waterproofing']],
    'Navy raincoat': ['ready', ['waterproofing']],
    'Navy baseball cap': ['incomplete', 'drawingId'],
    'Navy half-zip': ['incomplete', 'occasions'],
    'Black boots': ['incomplete', 'pattern'],
  })
})

test('what was saved from a package is skipped when it comes again', async () => {
  const first = await openMockPackage()
  const ready = first.items.flatMap((item) => {
    const step = nextStep(item, [])

    return step.kind === 'ready' ? [step.item] : []
  })
  expect([first.skipped, first.items.length, ready.length]).toEqual([0, 39, 36])
  await storeItems(database, ready, first.pictures)

  const again = await openMockPackage()

  expect(again.skipped).toBe(36)
  expect(again.items.map(({ draft }) => draft.name)).toEqual([
    'Navy baseball cap',
    'Navy half-zip',
    'Black boots',
  ])
})

test('a package of drawings changes only the drawing and its place, and a broken place is left out', async () => {
  await storeMockItems(
    database,
    MOCK_ITEMS.slice(0, 2).map((item) => Object.assign({}, item, { isPhoto: true })),
  )
  const [tShirt, shirt] = await readItems(database)
  const picture = await shrinkPicture(mockDrawing('black-t-shirt'))
  if (!tShirt || !shirt || !picture) throw new Error('There is nothing to compare.')
  const place = { x: 47, y: 91, width: 145, height: 203 }
  const drawing = 'images/new.webp'

  const review = await readPackage(
    database,
    zip({
      'items.json': strToU8(
        JSON.stringify({
          version: 1,
          items: [
            { id: tShirt.id, drawing, figure: place },
            { id: shirt.id, drawing, figure: { ...place, width: 'wide' } },
          ],
        }),
      ),
      [drawing]: await picture.bytes(),
    }),
    tShirt.wardrobeId,
  )

  const steps = review?.items.map((item) => nextStep(item, [tShirt, shirt]))
  expect(steps).toMatchObject([
    { kind: 'changed', differences: ['drawingId', 'figure'] },
    { kind: 'changed', differences: ['drawingId'] },
  ])
  const draft = review?.items[0]?.draft
  expect(draft?.figure).toEqual(place)
  const newDrawing = draft?.drawingId && review?.pictures.get(draft.drawingId)
  expect(newDrawing && (await looksSame(newDrawing, picture))).toBe(true)
})

test('only a readable drawing can update its placement on the figure', async () => {
  await storeMockItems(database, MOCK_ITEMS.slice(0, 1))
  const [shirt] = await readItems(database)
  const drawing = await shrinkPicture(mockDrawing('white-t-shirt'))
  if (!shirt || !drawing) throw new Error('The shirt or its drawing is missing.')
  const figure = { x: 12, y: 10, width: 25, height: 50 }
  const items = [{ id: shirt.id, drawing: 'shirt.webp', figure }]
  const files = { 'items.json': strToU8(JSON.stringify({ version: 1, items })) }

  const missing = await readPackage(database, zip(files), shirt.wardrobeId)
  expect(missing?.skipped).toBe(1)

  const file = zip({ ...files, 'shirt.webp': await drawing.bytes() })
  const review = await readPackage(database, file, shirt.wardrobeId)
  expect(review?.items[0]?.draft).toMatchObject({ figure })
  expect(review?.pictures.size).toBe(0)
})

test('a package brings back a picture that was lost', async () => {
  await storeMockItems(database, MOCK_ITEMS)
  const jacket = (await readItems(database)).find(({ name }) => name === 'Rain jacket')
  if (!jacket) throw new Error('There is no rain jacket.')
  await database.delete('images', jacket.drawingId)

  const { items, pictures } = await openMockPackage()

  const item = items.find(({ draft }) => draft.id === jacket.id)
  if (!item) throw new Error('The rain jacket is not in the review.')
  expect(nextStep(item, [jacket])).toMatchObject({ kind: 'changed', differences: ['drawingId'] })
  expect(item.draft.drawingId && pictures.has(item.draft.drawingId)).toBe(true)
})

test('a file that is not a package is refused, and a broken picture is only missing', async () => {
  const item = JSON.stringify({ version: 1, items: [{ name: 'Belt', drawing: 'images/belt.png' }] })
  const [flat] = await readWardrobes(database)
  const read = (file: Blob) => readPackage(database, file, flat.id)

  expect(await read(new Blob(['not a zip']))).toBeUndefined()
  expect(await read(zip({ 'backup.json': strToU8(item) }))).toBeUndefined()
  expect(await read(zip({ 'items.json': strToU8(item.slice(0, -2)) }))).toBeUndefined()

  const broken = await read(
    zip({ 'items.json': strToU8(item), 'images/belt.png': strToU8('not a picture') }),
  )
  expect(broken?.items.map(({ draft }) => [draft.name, draft.drawingId])).toEqual([
    ['Belt', undefined],
  ])
})

type Items = Awaited<ReturnType<typeof openMockPackage>>['items']

async function openMockPackage() {
  const [flat] = await readWardrobes(database)
  const review = await readPackage(database, await createMockPackage(), flat.id)
  if (!review) throw new Error('The package could not be read.')

  return review
}

async function describeSteps(items: Items) {
  const owned = await readItems(database)

  return Object.fromEntries(
    items.map((item) => {
      const step = nextStep(item, owned)
      if (step.kind === 'changed') return [item.draft.name, [step.kind, step.differences]]
      if (step.kind === 'alike') return [item.draft.name, [step.kind, step.current.name]]
      if (step.kind === 'incomplete') return [item.draft.name, [step.kind, step.missing]]

      return [item.draft.name, [step.kind, step.unsure]]
    }),
  )
}

function zip(files: Record<string, Uint8Array<ArrayBuffer>>): Blob {
  return new Blob([zipSync(files)])
}
