import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { expect, test } from 'vitest'

import { createBackup, readBackup, restoreBackup } from './backup.ts'
import { openDatabase } from './database.ts'
import { readImage, readItems } from './items.ts'
import { MOCK_ITEMS } from './mock/mock-items.ts'
import { storeMockHistory, storeMockItems } from './mock/mock-wardrobe.ts'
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
  if (!backup) throw new Error('The backup could not be read.')
  await restoreBackup(newPhone, backup)

  const items = await readItems(newPhone)
  expect(items.map(({ name }) => name)).toEqual(MOCK_ITEMS.map(({ name }) => name))
  expect(items[5]).toMatchObject({ type: 'sweater', status: 'laundry', warmth: 'medium' })
  expect(await newPhone.count('images')).toBe(25)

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

test('a file that is not a whole backup is refused', async () => {
  const whole = unzipSync(await (await backUpMockWardrobe()).bytes())
  const contents = strFromU8(whole['backup.json'] ?? new Uint8Array())
  const [firstPicture = ''] = Object.keys(whole)
  const { [firstPicture]: _missing, ...withoutOnePicture } = whole
  const withContents = (text: string) => zip({ ...whole, 'backup.json': strToU8(text) })

  expect(await readBackup(zip(whole))).toHaveProperty('items.length', 25)

  expect(await readBackup(new Blob(['not a zip']))).toBeUndefined()
  expect(await readBackup(zip(withoutOnePicture))).toBeUndefined()
  expect(await readBackup(withContents(contents.slice(0, -2)))).toBeUndefined()
  expect(await readBackup(withContents(withoutWardrobe(contents)))).toBeUndefined()
  expect(await readBackup(withContents(contents.replace('"cotton"', '"silk"')))).toBeUndefined()
  expect(
    await readBackup(withContents(contents.replace('"version": 2', '"version": 3'))),
  ).toBeUndefined()
})

test('a backup from before the history still brings the clothes back', async () => {
  const files = unzipSync(await (await backUpMockWardrobe()).bytes())
  const { worn: _worn, ...older } = JSON.parse(strFromU8(files['backup.json'] ?? new Uint8Array()))
  files['backup.json'] = strToU8(JSON.stringify({ ...older, version: 1 }))

  const backup = await readBackup(zip(files))

  expect(backup?.items).toHaveLength(25)
  expect(backup?.worn).toEqual([])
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

/** The second wardrobe gets another id, so its items are in none. */
function withoutWardrobe(contents: string): string {
  return contents.replace('8000-000000000001', '8000-000000000009')
}

function zip(files: Record<string, Uint8Array<ArrayBuffer>>): Blob {
  return new Blob([zipSync(files)])
}
