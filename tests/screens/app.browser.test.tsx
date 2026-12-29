import { strToU8, zipSync } from 'fflate'
import { expect, onTestFinished, test, vi } from 'vitest'

import { createBackup } from '@/data/backup.ts'
import { connect } from '@/data/database.ts'
import { readItems } from '@/data/items.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { mockDrawing, storeMockItems } from '@/data/mock/mock-wardrobe.ts'
import { shrinkPicture } from '@/data/picture-file.ts'

import { openApp } from './open-app.tsx'

const newerBackup = new File([zipSync({ 'backup.json': strToU8('{ "version": 8 }') })], 'newer.zip')

test('an empty wardrobe leads to adding clothes', async () => {
  const app = await openApp('/wardrobe')

  await app.getByRole('link', { name: 'Add clothes' }).click()

  await expect.element(app.getByRole('heading', { level: 1 })).toHaveTextContent('Add clothes')
})

test('the wardrobe lists stored items by section, with their drawing and status', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)

  const app = await openApp('/wardrobe')
  const tops = app.getByRole('region', { name: 'Tops' })
  const halfZip = tops.getByRole('listitem').filter({ hasText: 'Green half-zip' })
  const sweater = tops.getByRole('listitem').filter({ hasText: 'Navy merino sweater' })

  await expect.element(halfZip).toBeVisible()
  await expect.element(sweater.getByText('In the laundry')).toBeVisible()

  const drawing = halfZip.getByRole('presentation')
  await expect.poll(() => widthOf(drawing.element())).toBeGreaterThan(100)
})

test('an item sent to the laundry is found with a filter', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/wardrobe')

  await app.getByRole('link', { name: 'Rain jacket' }).click()
  await app.getByRole('button', { name: 'To the laundry' }).click()
  await expect.element(app.getByRole('button', { name: 'It is clean' })).toBeVisible()
  await app.getByRole('link', { name: 'Wardrobe' }).first().click()

  await app.getByRole('link', { name: 'Filters' }).click()
  await app.getByRole('button', { name: 'Green', exact: true }).click()
  await app.getByRole('button', { name: 'In the laundry' }).click()
  await app.getByRole('link', { name: 'Show 1 item' }).click()

  await expect.element(app.getByRole('link', { name: 'Rain jacket In the laundry' })).toBeVisible()
  await expect.element(app.getByRole('link', { name: 'Green half-zip' })).not.toBeInTheDocument()

  await app.getByRole('link', { name: 'Remove the filter Green' }).click()
  await app.getByRole('link', { name: 'Remove the filter In the laundry' }).click()
  await expect.element(app.getByRole('link', { name: 'Green half-zip' })).toBeVisible()
})

test('Undo brings back a deleted item with its picture', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/wardrobe')
  const jacket = app.getByRole('link', { name: 'Rain jacket' })

  await jacket.click()
  await app.getByRole('link', { name: 'Edit' }).click()
  await app.getByRole('button', { name: 'Delete item' }).click()
  await expect.element(app.getByRole('link', { name: 'Green half-zip' })).toBeVisible()
  await expect.element(jacket).not.toBeInTheDocument()

  await app.getByRole('button', { name: 'Undo' }).click()

  await expect.element(jacket).toBeVisible()
  const drawing = jacket.getByRole('presentation')
  await expect.poll(() => widthOf(drawing.element())).toBeGreaterThan(100)
})

test('a graphic is switched on for a top, on its page and in its form', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/wardrobe')
  const graphic = app.getByRole('switch', { name: 'Text or picture on the front' })

  await app.getByRole('link', { name: 'Rain jacket' }).click()
  await expect.element(app.getByRole('heading', { name: 'Rain jacket' })).toBeVisible()
  await expect.element(graphic).not.toBeInTheDocument()
  await app.getByRole('link', { name: 'Wardrobe' }).first().click()

  await app.getByRole('link', { name: 'Green half-zip' }).click()
  await expect.element(graphic).not.toBeChecked()
  await graphic.click()
  await expect.element(graphic).toBeChecked()
  await expect.poll(() => storedGraphicOf('Green half-zip')).toBe(true)

  await app.getByRole('link', { name: 'Edit' }).click()
  await expect.element(graphic).toBeChecked()
  await graphic.click()
  await app.getByRole('button', { name: 'Save' }).click()
  await expect.element(app.getByRole('heading', { name: 'Green half-zip' })).toBeVisible()
  await expect.element(graphic).not.toBeChecked()
  expect(await storedGraphicOf('Green half-zip')).toBeUndefined()
})

test('leaving a changed item asks first, and does not save it', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/wardrobe')
  const name = app.getByRole('textbox', { name: 'Name' })

  await app.getByRole('link', { name: 'Rain jacket' }).click()
  await app.getByRole('link', { name: 'Edit' }).click()
  await name.fill('Raincoat')
  await app.getByRole('link', { name: 'Back' }).click()
  await app.getByRole('button', { name: 'Stay here' }).click()
  await expect.element(name).toHaveValue('Raincoat')

  await app.getByRole('link', { name: 'Back' }).click()
  await app.getByRole('button', { name: 'Leave' }).click()

  await expect.element(app.getByRole('heading', { name: 'Rain jacket' })).toBeVisible()
})

test('another wardrobe shows its own clothes, and stays open', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/wardrobe')
  await expect.element(app.getByRole('link', { name: 'Rain jacket' })).toBeVisible()

  await app.getByRole('button', { name: 'City flat, choose another wardrobe' }).click()
  await app.getByRole('button', { name: 'Family home 5 items' }).click()

  await expect.element(app.getByRole('link', { name: 'Blue jeans' })).toBeVisible()
  await expect.element(app.getByRole('link', { name: 'Rain jacket' })).not.toBeInTheDocument()

  await app.unmount()
  const reopened = await openApp('/wardrobe')
  await expect.element(reopened.getByRole('link', { name: 'Blue jeans' })).toBeVisible()
})

test('clothes move to a new wardrobe, and Undo brings them back', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/wardrobe')

  await app.getByRole('button', { name: 'City flat, choose another wardrobe' }).click()
  await app.getByRole('link', { name: 'New wardrobe' }).click()
  await app.getByRole('textbox', { name: 'Name' }).fill('Lake house')
  await app.getByRole('button', { name: 'Save' }).click()
  await expect.element(app.getByText('Your wardrobe is empty')).toBeVisible()

  await app.getByRole('button', { name: 'Lake house, choose another wardrobe' }).click()
  await app.getByRole('button', { name: 'City flat 25 items' }).click()
  await app.getByRole('button', { name: 'City flat, choose another wardrobe' }).click()
  await app.getByRole('link', { name: 'Move clothes' }).click()
  await app.getByRole('button', { name: 'Rain jacket' }).click()
  await app.getByRole('button', { name: 'Gray blazer' }).click()
  await app.getByRole('button', { name: 'Move 2 items' }).click()
  await app.getByRole('button', { name: 'Lake house 0 items' }).click()

  await expect.element(app.getByText('2 items are now in Lake house')).toBeVisible()
  await expect.element(app.getByRole('link', { name: 'Green half-zip' })).toBeVisible()
  await expect.element(app.getByRole('link', { name: 'Rain jacket' })).not.toBeInTheDocument()

  await app.getByRole('button', { name: 'Undo' }).click()
  await expect.element(app.getByRole('link', { name: 'Rain jacket' })).toBeVisible()
})

test('a wardrobe is deleted only after its clothes have another place', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/wardrobe')

  await app.getByRole('button', { name: 'City flat, choose another wardrobe' }).click()
  await app.getByRole('link', { name: 'Edit wardrobe' }).click()
  await app.getByRole('button', { name: 'Delete wardrobe' }).click()
  await app.getByRole('button', { name: 'Family home 5 items' }).click()

  await expect.element(app.getByRole('link', { name: 'Rain jacket' })).toBeVisible()
  await expect.element(app.getByRole('link', { name: 'Blue jeans' })).toBeVisible()

  await app.getByRole('button', { name: 'Undo' }).click()
  await expect.element(app.getByRole('link', { name: 'Blue jeans' })).not.toBeInTheDocument()
  await expect.element(app.getByRole('link', { name: 'Rain jacket' })).toBeVisible()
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
  await app.getByLabelText('Restore').upload(newerBackup)
  await expect.element(app.getByText(/^A newer SuitUp made this backup/)).toBeVisible()
  await app.getByLabelText('Restore').upload(new File([backup], 'backup.zip'))
  await app.getByRole('button', { name: 'Replace' }).click()
  await expect.element(app.getByText('30 items are back')).toBeVisible()
  await app.getByRole('link', { name: 'Wardrobe' }).click()

  await expect.element(row.getByRole('presentation')).toBeVisible()
})

const bottomOf = (element: Element) => element.getBoundingClientRect().bottom
const topOfBowTie = () => document.querySelector('[data-bow-tie]')?.getBoundingClientRect().top ?? 0

test.each([
  { problem: 'a newer backup', file: newerBackup, says: /^A newer SuitUp made this backup/ },
  { problem: 'another file', file: new File(['text'], 'other.zip'), says: /^This file is not/ },
])(
  'Settings shows the whole message about $problem, above the navigation',
  async ({ file, says }) => {
    await storeMockItems(await connect(), MOCK_ITEMS)
    const app = await openApp('/settings')
    const restore = app.getByLabelText('Restore')
    const message = app.getByText(says)

    await restore.upload(file)
    await expect.element(message).toBeVisible()
    expect(bottomOf(message.element())).toBeLessThan(topOfBowTie())

    window.scrollTo(0, 0)
    await restore.upload(file)
    await expect.poll(() => bottomOf(message.element())).toBeLessThan(topOfBowTie())
  },
)

test('a backup brings everything back when no screen opens', async () => {
  const database = await connect()
  await storeMockItems(database, MOCK_ITEMS)
  const backup = await createBackup(database, '2026-12-01T09:00:00.000Z')
  // What an older version of the app could write: a belt is not a piece.
  const [item] = await readItems(database)
  if (!item) throw new Error('The wardrobe is empty.')
  const pieces = JSON.parse(`{ "belt": "${item.id}" }`)
  await database.put('worn', { day: '2026-12-27', occasion: 'work', pieces, accessories: [] })

  const app = await openApp('/wardrobe')
  await expect.element(app.getByText('This screen did not load')).toBeVisible()
  await app.getByLabelText('Restore').upload(new File(['not a backup'], 'other.zip'))
  await expect.element(app.getByText(/^This file is not a whole SuitUp backup/)).toBeVisible()
  await app.getByLabelText('Restore').upload(newerBackup)
  await expect.element(app.getByText(/^A newer SuitUp made this backup/)).toBeVisible()
  await app.getByLabelText('Restore').upload(new File([backup], 'backup.zip'))
  const question = app.getByRole('dialog', { name: 'Replace all your clothes?' })
  await expect
    .element(question.getByText(/^The backup from 1 December 2026 has 30 items/))
    .toBeVisible()
  await question.getByRole('button', { name: 'Replace' }).click()

  await expect.element(app.getByRole('link', { name: 'Rain jacket' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Suit up' })).toBeVisible()
})

test('Today reminds of a backup until there is one', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/')
  const reminder = app.getByRole('link', { name: /^You have no backup yet/ })

  await reminder.click()
  await app.getByRole('button', { name: 'Save a backup' }).click()
  await expect.element(app.getByText(/^The backup is whole/)).toBeVisible()
  await app.getByRole('link', { name: 'Today' }).first().click()

  await expect.element(app.getByRole('link', { name: 'Settings' })).toBeVisible()
  await expect.element(reminder).not.toBeInTheDocument()
})

test('Settings warns while the phone does not promise to keep the clothes', async () => {
  const asking = vi.spyOn(navigator.storage, 'persist').mockResolvedValue(false)
  onTestFinished(() => asking.mockRestore())
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/settings')
  const warning = app.getByText(/may delete them when it runs out of space/)
  await expect.element(warning).toBeVisible()

  asking.mockResolvedValue(true)
  await app.getByRole('link', { name: 'Today' }).first().click()
  await app.getByRole('link', { name: 'Settings' }).click()

  await expect.element(app.getByRole('heading', { name: 'Your data' })).toBeVisible()
  await expect.element(warning).not.toBeInTheDocument()
})

function widthOf(image: Element): number {
  return image instanceof HTMLImageElement ? image.naturalWidth : 0
}

async function storedGraphicOf(name: string) {
  const items = await readItems(await connect())

  return items.find((item) => item.name === name)?.hasGraphic
}
