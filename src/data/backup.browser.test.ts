import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { deleteDB } from 'idb'
import { afterEach, expect, test } from 'vitest'

import { createBackup, readBackup, restoreBackup } from './backup.ts'
import { openDatabase } from './database.ts'
import { MOCK_ITEMS } from './mock/mock-items.ts'
import { storeMockItems } from './mock/mock-wardrobe.ts'
import { readImage, readItems } from './wardrobe.ts'

const OLD_PHONE = 'klozet-old-phone'
const NEW_PHONE = 'klozet-new-phone'

afterEach(() => Promise.all([deleteDB(OLD_PHONE), deleteDB(NEW_PHONE)]))

test('a backup brings the same items and pictures to another phone', async () => {
  const file = await backUpMockWardrobe()
  const newPhone = await openDatabase(NEW_PHONE)
  await storeMockItems(newPhone, MOCK_ITEMS.slice(-1))

  const backup = await readBackup(file)
  if (!backup) throw new Error('The backup could not be read.')
  await restoreBackup(newPhone, backup)

  const items = await readItems(newPhone)
  expect(items.map(({ name }) => name)).toEqual(MOCK_ITEMS.map(({ name }) => name))
  expect(items[3]).toMatchObject({ type: 'sweater', status: 'laundry', warmth: 'medium' })
  expect(await newPhone.count('images')).toBe(20)

  const [tShirt] = items
  if (!tShirt) throw new Error('The wardrobe is empty.')
  const drawing = await readImage(newPhone, tShirt.drawingId)
  expect(drawing.type).toBe('image/svg+xml')
  expect(await drawing.text()).toMatch(/^<svg.*<\/svg>\s*$/s)

  newPhone.close()
})

test('a file that is not a whole backup is refused', async () => {
  const whole = unzipSync(await (await backUpMockWardrobe()).bytes())
  const contents = strFromU8(whole['backup.json'] ?? new Uint8Array())
  const [firstPicture = ''] = Object.keys(whole)
  const { [firstPicture]: _missing, ...withoutOnePicture } = whole
  const withContents = (text: string) => zip({ ...whole, 'backup.json': strToU8(text) })

  expect(await readBackup(zip(whole))).toHaveProperty('items.length', 20)

  expect(await readBackup(new Blob(['not a zip']))).toBeUndefined()
  expect(await readBackup(zip(withoutOnePicture))).toBeUndefined()
  expect(await readBackup(withContents(contents.slice(0, -2)))).toBeUndefined()
  expect(await readBackup(withContents(contents.replace('"cotton"', '"silk"')))).toBeUndefined()
  expect(
    await readBackup(withContents(contents.replace('"version": 1', '"version": 2'))),
  ).toBeUndefined()
})

test('a file that unpacks into too much is refused', async () => {
  const twentyOneMegabytes = new Uint8Array(21 * 1024 ** 2)

  expect(await readBackup(zip({ 'backup.json': twentyOneMegabytes }))).toBeUndefined()
})

async function backUpMockWardrobe(): Promise<Blob> {
  const oldPhone = await openDatabase(OLD_PHONE)
  await storeMockItems(oldPhone, MOCK_ITEMS)
  const file = await createBackup(oldPhone, '2026-12-27T09:00:00.000Z')
  oldPhone.close()

  return file
}

function zip(files: Record<string, Uint8Array<ArrayBuffer>>): Blob {
  return new Blob([zipSync(files)])
}
