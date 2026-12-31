import { strToU8, zipSync } from 'fflate'
import { expect, onTestFinished, test, vi } from 'vitest'

import { createBackup } from '@/data/backup.ts'
import { connect } from '@/data/database.ts'
import { readItems } from '@/data/items.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { mockDrawing, storeMockItems } from '@/data/mock/mock-wardrobe.ts'
import { shrinkPicture } from '@/data/picture-file.ts'

import { openApp } from './open-app.tsx'

const newerBackup = new File(
  [zipSync({ 'backup.json': strToU8('{ "version": 11 }') })],
  'newer.zip',
)

test('an item that lost its picture stops the backup, until it gets a new one', async () => {
  const database = await connect()
  await storeMockItems(database, MOCK_ITEMS)
  const jacket = (await readItems(database)).find(({ name }) => name === 'Rain jacket')
  if (!jacket) throw new Error('There is no rain jacket.')
  await database.delete('images', jacket.drawingId)
  const app = await openApp('/settings')

  await app.getByRole('button', { name: 'Save a backup' }).click()

  await expect.element(app.getByText(/^“Rain jacket” has lost its picture/)).toBeVisible()

  const drawing = await shrinkPicture(mockDrawing('navy-raincoat'))
  if (!drawing) throw new Error('The drawing cannot be opened.')
  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('link', { name: 'Rain jacket' }).click()
  await app.getByRole('link', { name: 'Edit' }).click()
  await app.getByRole('button', { name: 'Picture' }).click()
  await app.getByLabelText('Choose from the phone').upload(new File([drawing], 'jacket.webp'))
  await expect.element(app.getByRole('dialog')).not.toBeInTheDocument()
  await app.getByRole('button', { name: 'Save' }).click()
  await expect.element(app.getByRole('heading', { name: 'Rain jacket' })).toBeVisible()
  // The place on the figure was made for the lost drawing.
  const saved = (await readItems(database)).find(({ id }) => id === jacket.id)
  expect([jacket.figure?.width, saved?.figure]).toEqual([196, undefined])

  await app.getByRole('link', { name: 'Today' }).click()
  await app.getByRole('link', { name: 'Settings' }).click()
  await app.getByRole('button', { name: 'Save a backup' }).click()
  await expect.element(app.getByText(/^Last backup:/)).toBeVisible()
})

test('leaving Settings while a backup is being made still starts the download', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS.slice(0, 1))
  const app = await openApp('/settings')
  const held = Promise.withResolvers<Uint8Array<ArrayBuffer>>()
  const bytes = vi.spyOn(Blob.prototype, 'bytes').mockImplementationOnce(() => held.promise)
  const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  onTestFinished(() => {
    bytes.mockRestore()
    download.mockRestore()
  })

  await app.getByRole('button', { name: 'Save a backup' }).click()
  await expect.poll(() => bytes.mock.calls.length).toBeGreaterThan(0)
  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await expect.element(app.getByRole('link', { name: 'White T-shirt' })).toBeVisible()
  held.resolve(await mockDrawing('white-t-shirt').bytes())

  await expect.poll(() => download.mock.calls.length).toBe(1)
})

test('a wardrobe with no items can be backed up and a restore can be cancelled', async () => {
  const database = await connect()
  const backup = await createBackup(database, '2026-12-01T09:00:00.000Z')
  const app = await openApp('/settings')

  await app.getByLabelText('Restore').upload(new File([backup], 'backup.zip'))
  await app.getByRole('button', { name: 'Keep what I have' }).click()
  await expect.element(app.getByText('No backup yet')).toBeVisible()
  await app.getByRole('button', { name: 'Save a backup' }).click()
  await expect.element(app.getByText(/^Last backup:/)).toBeVisible()
})

test('a restore also brings back a picture that was lost', async () => {
  const database = await connect()
  await storeMockItems(database, MOCK_ITEMS)
  const backup = await createBackup(database, '2026-12-01T09:00:00.000Z')
  const jacket = (await readItems(database)).find(({ name }) => name === 'Rain jacket')
  if (!jacket) throw new Error('There is no rain jacket.')
  await database.delete('images', jacket.drawingId)
  const app = await openApp('/wardrobe')
  const row = app.getByRole('listitem').filter({ hasText: 'Rain jacket' })
  await expect.element(row).toBeVisible()
  await expect.element(row.getByRole('presentation')).not.toBeInTheDocument()

  await app.getByRole('link', { name: 'Today' }).click()
  await app.getByRole('link', { name: 'Settings' }).click()
  await app.getByLabelText('Restore').upload(new File([backup], 'backup.zip'))
  await app.getByRole('button', { name: 'Replace' }).click()
  await expect.element(app.getByText('30 items are back')).toBeVisible()
  await app.getByRole('link', { name: 'Wardrobe' }).click()

  await expect.element(row.getByRole('presentation')).toBeVisible()
})

const bottomOf = (element: Element) => element.getBoundingClientRect().bottom
const topOfBowTie = () => document.querySelector('[data-bow-tie]')?.getBoundingClientRect().top ?? 0

test('Settings shows the whole message about a newer backup, above the navigation', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/settings')
  const restore = app.getByLabelText('Restore')
  const message = app.getByText(/^This backup is from a newer SuitUp/)

  await restore.upload(newerBackup)
  await expect.element(message).toBeVisible()
  expect(bottomOf(message.element())).toBeLessThan(topOfBowTie())

  window.scrollTo(0, 0)
  await restore.upload(newerBackup)
  await expect.poll(() => bottomOf(message.element())).toBeLessThan(topOfBowTie())
})

test('a backup brings everything back when no screen opens', async () => {
  const database = await connect()
  await storeMockItems(database, MOCK_ITEMS)
  const backup = await createBackup(database, '2026-12-01T09:00:00.000Z')
  // What an older version of the app could write: a belt is not a piece.
  const [item] = await readItems(database)
  if (!item) throw new Error('The wardrobe is empty.')
  const pieces = JSON.parse(`{ "belt": "${item.id}" }`)
  await database.put('worn', {
    day: '2026-12-27',
    part: 'day',
    occasion: 'work',
    pieces,
    accessories: [],
  })

  const app = await openApp('/wardrobe')
  await expect.element(app.getByText('This screen didn’t load')).toBeVisible()
  await app.getByLabelText('Restore').upload(new File(['not a backup'], 'other.zip'))
  await expect.element(app.getByText(/^This isn’t a complete SuitUp backup/)).toBeVisible()
  await app.getByLabelText('Restore').upload(new File([backup], 'backup.zip'))
  const question = app.getByRole('dialog', { name: 'Replace all wardrobes?' })
  await expect
    .element(question.getByText(/^The backup from 1 December 2026 has 30 items/))
    .toBeVisible()
  await question.getByRole('button', { name: 'Replace' }).click()

  await expect.element(app.getByRole('link', { name: 'Rain jacket' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Suit up' })).toBeVisible()
})

test('Settings warns while the phone does not promise to keep the clothes', async () => {
  const asking = vi.spyOn(navigator.storage, 'persist').mockResolvedValue(false)
  onTestFinished(() => asking.mockRestore())
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/settings')
  const warning = app.getByText(/may delete them when it’s full/)
  await expect.element(warning).toBeVisible()

  asking.mockResolvedValue(true)
  await app.getByRole('link', { name: 'Back' }).click()
  await app.getByRole('link', { name: 'Settings' }).click()

  await expect.element(app.getByRole('heading', { name: 'Backup' })).toBeVisible()
  await expect.element(warning).not.toBeInTheDocument()
})

test('a phone without space says so', async () => {
  const app = await openApp('/settings')
  const saving = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('There is no space left.', 'QuotaExceededError')
  })
  onTestFinished(() => saving.mockRestore())

  await app.getByRole('combobox', { name: 'From' }).selectOptions('9:00')

  await expect.element(app.getByText(/because the phone is full/)).toBeVisible()
})
