import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { expect, test } from 'vitest'

import { imageIdSchema, itemIdSchema } from '@/domain/item.ts'
import type { Part } from '@/domain/moment.ts'
import type { WornOutfit } from '@/domain/worn.ts'

import { BrokenBackupError, createBackup, readBackup, restoreBackup } from './backup.ts'
import { openDatabase } from './database.ts'
import { readImage, readItems } from './items.ts'
import { MOCK_ITEMS } from './mock/mock-items.ts'
import { storeMockHistory, storeMockItems } from './mock/mock-wardrobe.ts'
import version1 from './old-backups/version-1.zip?url'
import version2 from './old-backups/version-2.zip?url'
import version3 from './old-backups/version-3.zip?url'
import version4 from './old-backups/version-4.zip?url'
import version5 from './old-backups/version-5.zip?url'
import version6 from './old-backups/version-6.zip?url'
import version7 from './old-backups/version-7.zip?url'
import version8 from './old-backups/version-8.zip?url'
import version9 from './old-backups/version-9.zip?url'
import { readWardrobes, storeWardrobe } from './wardrobes.ts'
import { readWorn } from './worn.ts'

const OLD_PHONE = 'suitup-old-phone'
const NEW_PHONE = 'suitup-new-phone'

test('a backup brings the same items and pictures to another phone', async () => {
  const file = await backUpMockWardrobe()
  const newPhone = await openDatabase(NEW_PHONE)
  await storeMockItems(newPhone, MOCK_ITEMS.slice(-1))
  const [flat] = await readWardrobes(newPhone)
  await storeWardrobe(newPhone, { ...flat, name: 'Old name' })

  const backup = await readBackup(file)
  if (!backup || backup === 'newer') throw new Error('The backup could not be read.')
  await restoreBackup(newPhone, backup)

  const items = await readItems(newPhone)
  expect(items.map(({ name }) => name)).toEqual(MOCK_ITEMS.map(({ name }) => name))
  expect(items[5]).toMatchObject({ type: 'sweater', status: 'laundry', warmth: 'medium' })
  expect(await newPhone.count('images')).toBe(30)

  const worn = await readWorn(newPhone)
  expect(worn).toHaveLength(48)
  expect(worn.at(-1)).toMatchObject({
    day: '2026-12-26',
    occasion: 'work',
    pieces: { base: items[1]?.id, middle: items[4]?.id },
  })

  const wardrobes = await readWardrobes(newPhone)
  const nameOfWardrobe = (index: number) =>
    wardrobes.find(({ id }) => id === items[index]?.wardrobeId)?.name
  expect(wardrobes.map(({ name }) => name)).toEqual(['City flat', 'Family home'])
  expect([nameOfWardrobe(5), nameOfWardrobe(6)]).toEqual(['City flat', 'Family home'])

  const [tShirt] = items
  if (!tShirt) throw new Error('The wardrobe is empty.')
  const drawing = await readImage(newPhone, tShirt.drawingId)
  expect(drawing?.type).toBe('image/svg+xml')
  expect(await drawing?.text()).toMatch(/^<svg.*<\/svg>\s*$/s)

  newPhone.close()
})

test('what older versions did not know comes back too, from a backup that they refuse', async () => {
  const oldPhone = await openDatabase(OLD_PHONE)
  await storeMockItems(
    oldPhone,
    MOCK_ITEMS.flatMap((item) => {
      if (item.type === 'jacket') return [{ ...item, fitsOverBlazer: false, layerRoom: 'slim' }]
      if (['turtleneck', 'long-sleeve', 'sweatshirt'].includes(item.type)) return [item]

      return []
    }),
  )
  const file = await createBackup(oldPhone, '2026-12-28T09:00:00.000Z')
  oldPhone.close()

  const contents = strFromU8(unzipSync(await file.bytes())['backup.json'] ?? new Uint8Array())
  expect(JSON.parse(contents)).toHaveProperty('version', 10)

  const newPhone = await openDatabase(NEW_PHONE)
  const backup = await readBackup(file)
  if (!backup || backup === 'newer') throw new Error('The backup could not be read.')
  await restoreBackup(newPhone, backup)

  expect(await readItems(newPhone)).toMatchObject([
    { type: 'sweatshirt', hasGraphic: true, figure: { x: 22, y: 74, width: 196, height: 240 } },
    { type: 'jacket', fitsOverBlazer: false, layerRoom: 'slim' },
    { type: 'long-sleeve', pattern: 'fine' },
    { type: 'turtleneck', primaryColor: 'taupe' },
  ])

  newPhone.close()
})

test('a backup keeps the outfit preferences and shade overrides of its wardrobe', async () => {
  const db = await openDatabase(OLD_PHONE)
  await storeMockItems(db, MOCK_ITEMS)
  const items = await readItems(db)
  const [wardrobe] = await readWardrobes(db)
  const base = items.find((item) => item.type === 'shirt')
  const bottom = items.find((item) => item.type === 'jeans')
  const footwear = items.find((item) => item.type === 'boots')
  if (!base || !bottom || !footwear) throw new Error('Missing sample outfit')
  await db.put('items', { ...bottom, lightness: 'dark', colorStrength: 'muted', wash: 'faded' })
  await storeWardrobe(db, {
    ...wardrobe,
    preferences: {
      favorites: [{ base: base.id, bottom: bottom.id, footwear: footwear.id }],
      excluded: [[base.id, footwear.id]],
    },
  })
  const backup = await readBackup(await createBackup(db, '2026-12-30T09:00:00.000Z'))
  db.close()
  if (!backup || backup === 'newer') throw new Error('Unreadable backup')
  const restored = await openDatabase(NEW_PHONE)
  await restoreBackup(restored, backup)
  expect((await readWardrobes(restored))[0].preferences).toEqual({
    favorites: [{ base: base.id, bottom: bottom.id, footwear: footwear.id }],
    excluded: [[base.id, footwear.id]],
  })
  expect(await restored.get('items', bottom.id)).toMatchObject({
    lightness: 'dark',
    colorStrength: 'muted',
    wash: 'faded',
  })
  restored.close()
})

test('a file that is not a whole backup is refused', async () => {
  const whole = unzipSync(await (await backUpMockWardrobe()).bytes())
  const [firstPicture = ''] = Object.keys(whole)
  const { [firstPicture]: _missing, ...withoutOnePicture } = whole
  const { 'checksums.json': _checksums, ...withoutChecksums } = whole

  expect(await readBackup(zip(whole))).toHaveProperty('items.length', 30)

  expect(await readBackup(new Blob(['not a zip']))).toBeUndefined()
  expect(await readBackup(zip(withoutOnePicture))).toBeUndefined()
  expect(await readBackup(zip(withoutChecksums))).toBeUndefined()
  expect(await readBackup(zip({ ...whole, 'checksums.json': strToU8('{}') }))).toBeUndefined()
  expect(await readBackup(zip({ ...whole, 'extra.png': strToU8('unchecked') }))).toBeUndefined()
})

test('a wardrobe larger than one import package can still be backed up', async () => {
  const phone = await openDatabase(OLD_PHONE)
  await storeMockItems(phone, MOCK_ITEMS.slice(0, 1))
  const [shirt] = await readItems(phone)
  if (!shirt) throw new Error('The wardrobe is empty.')
  const picture = await readImage(phone, shirt.drawingId)
  if (!picture) throw new Error('The shirt has no picture.')
  const items = Array.from({ length: 2001 }, () => ({
    ...shirt,
    id: itemIdSchema.parse(crypto.randomUUID()),
    drawingId: imageIdSchema.parse(crypto.randomUUID()),
  }))
  const createdAt = '2026-12-27T09:00:00.000Z'
  await restoreBackup(phone, {
    createdAt,
    wardrobes: await readWardrobes(phone),
    items,
    worn: [],
    pictures: new Map(items.map(({ drawingId }) => [drawingId, picture])),
  })

  const file = await createBackup(phone, createdAt)
  expect(await readBackup(file)).toHaveProperty('items.length', 2001)
  phone.close()
})

const fromVersion = (version: number) =>
  readBackup(zip({ 'backup.json': strToU8(JSON.stringify({ version, shoes: [] })) }))

test('a backup from a newer app is told apart, whatever else is in it', async () => {
  expect(await fromVersion(11)).toBe('newer')
  expect(await fromVersion(10)).toBeUndefined()
})

const wornIn = (part: Part): WornOutfit => ({
  day: '2026-12-28',
  part,
  occasion: 'work',
  pieces: {},
  accessories: [],
})

test('an outfit for the day and one for the night of the same occasion are both in a backup', async () => {
  const phone = await openDatabase(OLD_PHONE)
  await storeMockItems(phone, MOCK_ITEMS.slice(0, 1))
  await phone.put('worn', wornIn('day'))
  await phone.put('worn', wornIn('night'))

  const file = await createBackup(phone, '2026-12-28T09:00:00.000Z')

  expect(await readBackup(file)).toMatchObject({ worn: [wornIn('day'), wornIn('night')] })
  phone.close()
})

test('one damaged byte in any file of a backup is enough to refuse it', async () => {
  const whole = unzipSync(await (await backUpMockWardrobe()).bytes())
  const names = Object.keys(whole)
  expect(names).toHaveLength(32)

  const accepted = await Promise.all(
    names.map(async (name) => {
      const damaged = whole[name]?.slice() ?? new Uint8Array()
      const middle = Math.floor(damaged.length / 2)
      damaged[middle] = (damaged[middle] ?? 0) ^ 1

      return (await readBackup(zip({ ...whole, [name]: damaged }))) ? name : undefined
    }),
  )

  expect(accepted.filter(Boolean)).toEqual([])
})

const WORN_IN_OLD_BACKUPS = [
  {
    day: '2026-12-27',
    part: 'day',
    occasion: 'work',
    pieces: {
      outer: '00000000-0000-4000-a000-000000000001',
      base: '00000000-0000-4000-a000-000000000000',
      bottom: '00000000-0000-4000-a000-000000000002',
      footwear: '00000000-0000-4000-a000-000000000003',
    },
    accessories: ['00000000-0000-4000-a000-000000000004', '4e0c7d3b-9c3f-4f86-8a3b-8c4c6d4f5a44'],
  },
]

// They stand for files that may be the only copy left, so never edit them. The app made versions 2 to 9, and
// version 1 is the same file as that version wrote it, without the history.
test.for([
  { version: 1, url: version1, worn: [] },
  { version: 2, url: version2, worn: WORN_IN_OLD_BACKUPS },
  { version: 3, url: version3, worn: WORN_IN_OLD_BACKUPS },
  { version: 4, url: version4, worn: WORN_IN_OLD_BACKUPS },
  { version: 5, url: version5, worn: WORN_IN_OLD_BACKUPS },
  { version: 6, url: version6, worn: WORN_IN_OLD_BACKUPS },
  { version: 7, url: version7, worn: WORN_IN_OLD_BACKUPS },
  { version: 8, url: version8, worn: WORN_IN_OLD_BACKUPS },
  { version: 9, url: version9, worn: WORN_IN_OLD_BACKUPS },
])('a backup from version $version still brings everything back', async ({ url, worn }) => {
  const phone = await openDatabase(NEW_PHONE)

  const backup = await readBackup(await (await fetch(url)).blob())
  if (!backup || backup === 'newer') throw new Error('The backup could not be read.')
  await restoreBackup(phone, backup)

  const items = await readItems(phone)
  expect(items.map(({ name }) => name)).toEqual([
    'Light blue shirt',
    'Rain jacket',
    'Blue jeans',
    'Brown boots',
    'Brown belt',
  ])
  expect(items[1]).toMatchObject({ type: 'jacket', warmth: 'light', waterproofing: 'full' })
  expect(items[4]).toMatchObject({
    status: 'laundry',
    brand: 'Zara',
    purchaseDate: '2025-03-14',
    notes: 'A gift',
    photoId: '0b9a4d4c-3b0e-4f0e-9f38-5a55f1a3f0d2',
  })
  expect(await phone.count('images')).toBe(6)
  expect((await readWardrobes(phone)).map(({ name }) => name)).toEqual(['City flat', 'Family home'])
  expect(await readWorn(phone)).toEqual(worn)

  phone.close()
})

test.for([
  { reason: 'an item is there twice', change: ['a000-000000000001', 'a000-000000000000'] },
  { reason: 'two items share a picture', change: ['b000-000000000001', 'b000-000000000000'] },
  { reason: 'an item is in no wardrobe', change: ['8000-000000000001', '8000-000000000009'] },
  { reason: 'a value is unknown', change: ['"cotton"', '"silk"'] },
  { reason: 'its version is not a whole number', change: ['"version": 2', '"version": 6.5'] },
  { reason: 'it is cut', change: [/\}\s*$/, ''] },
] as const)('an older backup is refused when $reason', async ({ change: [from, to] }) => {
  const files = unzipSync(await (await fetch(version2)).bytes())
  const contents = strFromU8(files['backup.json'] ?? new Uint8Array())
  const changed = contents.replace(from, to)
  expect(changed).not.toBe(contents)

  expect(await readBackup(zip({ ...files, 'backup.json': strToU8(changed) }))).toBeUndefined()
})

test('a backup that could not be restored is never handed over', async () => {
  const phone = await openDatabase(OLD_PHONE)
  await storeMockItems(phone, MOCK_ITEMS.slice(0, 2))
  const [one, other] = await readItems(phone)
  if (!one || !other) throw new Error('The wardrobe is empty.')
  await phone.put('items', { ...one, drawingId: other.drawingId })

  await expect(createBackup(phone, '2026-12-27T09:00:00.000Z')).rejects.toThrow(BrokenBackupError)

  phone.close()
})

test('a file that unpacks into too much is refused', async () => {
  const twentyOneMegabytes = new Uint8Array(21 * 1024 ** 2)

  expect(await readBackup(zip({ 'backup.json': twentyOneMegabytes }))).toBeUndefined()
})

async function backUpMockWardrobe(): Promise<Blob> {
  const oldPhone = await openDatabase(OLD_PHONE)
  await storeMockItems(oldPhone, MOCK_ITEMS)
  await storeMockHistory(oldPhone, Date.parse('2026-12-27T09:00:00.000Z'))
  const file = await createBackup(oldPhone, '2026-12-27T09:00:00.000Z')
  oldPhone.close()

  return file
}

function zip(files: Record<string, Uint8Array<ArrayBuffer>>): Blob {
  return new Blob([zipSync(files)])
}
