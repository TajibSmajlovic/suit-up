import { strToU8, zipSync } from 'fflate'
import { expect, test } from 'vitest'
import type { Locator } from 'vitest/browser'

import { connect } from '@/data/database.ts'
import { readItems } from '@/data/items.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { createMockPackage } from '@/data/mock/mock-package.ts'
import { mockDrawing, storeMockItems } from '@/data/mock/mock-wardrobe.ts'
import { shrinkPicture } from '@/data/picture-file.ts'

import { openApp } from './open-app.tsx'

test('a package is reviewed, and everything from it goes to the chosen wardrobe', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/add')
  await pickPackage(app, await createMockPackage())
  await expect.element(app.getByRole('heading', { name: 'Review 11 items' })).toBeVisible()

  await app.getByRole('button', { name: 'City flat, choose another wardrobe' }).click()
  await app.getByRole('button', { name: 'Family home 5 items' }).click()

  await app.getByRole('link', { name: /^Light blue cotton shirt/ }).click()
  await app.getByRole('button', { name: 'It’s the same, skip it' }).click()
  await app.getByRole('link', { name: /^Navy umbrella/ }).click()
  await app.getByRole('button', { name: 'Keep mine' }).click()
  await app.getByRole('link', { name: /^Camel coat/ }).click()
  const kept = app.getByText('“Navy umbrella” stays as it was')
  const keep = app.getByRole('button', { name: 'Keep mine' })
  await expect.element(kept).toBeVisible()
  await expect.element(keep).toBeVisible()
  expect(edgesOf(kept).bottom).toBeLessThan(edgesOf(keep).top)
  await app.getByRole('button', { name: 'Use the one from the package' }).click()

  await app.getByRole('link', { name: /^Navy half-zip/ }).click()
  await app.getByRole('button', { name: 'Choose the occasions' }).click()
  await app.getByRole('button', { name: 'Work', exact: true }).click()
  await app.getByRole('button', { name: 'Done' }).click()
  await app.getByRole('button', { name: 'Confirm' }).click()

  await app.getByRole('link', { name: /^Navy baseball cap/ }).click()
  await app.getByRole('button', { name: 'Leave it out' }).click()
  await app.getByRole('link', { name: /^Black boots/ }).click()
  await app.getByRole('button', { name: 'Leave it out' }).click()
  const message = app.getByText('“Black boots” is left out')
  const save = app.getByRole('button', { name: 'Save 7 items' })
  await expect.element(message).toBeVisible()
  await expect.element(save).toBeVisible()
  expect(edgesOf(message).bottom).toBeLessThan(edgesOf(save).top)
  await save.click()

  await expect
    .element(app.getByRole('button', { name: 'Family home, choose another wardrobe' }))
    .toBeVisible()
  await expect.element(app.getByRole('link', { name: 'Navy half-zip' })).toBeVisible()
  await expect.element(app.getByRole('link', { name: 'Navy baseball cap' })).not.toBeInTheDocument()
  // What was there before stays where it was, also when the package has changed it.
  await app.getByRole('button', { name: 'Family home, choose another wardrobe' }).click()
  await app.getByRole('button', { name: 'City flat 25 items' }).click()
  await app.getByRole('link', { name: /^Camel coat/ }).click()
  await expect.element(app.getByText('Medium', { exact: true })).toBeVisible()
})

test('what is changed in the wardrobe during a review is still there after it', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const otherDrawing = await shrinkPicture(mockDrawing('black-coat'))
  if (!otherDrawing) throw new Error('The drawing cannot be opened.')
  const app = await openApp('/add')
  await pickPackage(app, await createMockPackage())
  await app.getByRole('link', { name: /^Camel coat/ }).click()
  await app.getByRole('button', { name: 'Use the one from the package' }).click()
  await expect.element(app.getByRole('link', { name: /^Camel coat.*Replaces/ })).toBeVisible()

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('link', { name: /^Camel coat/ }).click()
  await app.getByRole('link', { name: 'Edit' }).click()
  await app.getByRole('button', { name: 'Picture' }).click()
  await app.getByLabelText('Choose from the phone').upload(new File([otherDrawing], 'coat.webp'))
  await expect.element(app.getByRole('dialog')).not.toBeInTheDocument()
  await app.getByRole('textbox', { name: 'Name' }).fill('My coat')
  await app.getByRole('button', { name: 'Save' }).click()
  await app.getByRole('button', { name: 'To the laundry' }).click()
  await expect.element(app.getByRole('button', { name: 'Mark as clean' })).toBeVisible()

  await app.getByRole('link', { name: 'Add' }).click()
  await app.getByRole('link', { name: 'Continue the review' }).click()
  await app.getByRole('button', { name: /^Save \d+ items$/ }).click()
  await expect.element(app.getByText(/^\d+ items are saved$/)).toBeVisible()

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('link', { name: 'My coat Laundry' }).click()
  await expect.element(app.getByText('Medium', { exact: true })).toBeVisible()
  const picture = app.getByRole('main').getByRole('presentation')
  await expect.element(picture).toHaveProperty('naturalWidth', await widthOf(otherDrawing))
})

test('all changes are taken at once, and one of them can still be turned down', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/add')
  await pickPackage(app, await createMockPackage())

  await app.getByRole('button', { name: 'Use all from the package' }).click()
  await expect.element(app.getByRole('link', { name: /^Camel coat.*Replaces/ })).toBeVisible()
  await expect
    .element(app.getByRole('button', { name: 'Use all from the package' }))
    .not.toBeInTheDocument()

  await app.getByRole('link', { name: /^Navy umbrella/ }).click()
  await app.getByRole('button', { name: 'Keep mine' }).click()
  await expect.element(app.getByText('“Navy umbrella” stays as it was')).toBeVisible()
  await app.getByRole('button', { name: /^Save \d+ items$/ }).click()
  await expect.element(app.getByText(/^\d+ items are saved$/)).toBeVisible()

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('link', { name: /^Camel coat/ }).click()
  await expect.element(app.getByText('Medium', { exact: true })).toBeVisible()
  await app.getByRole('link', { name: 'Wardrobe' }).first().click()
  await app.getByRole('link', { name: 'Navy umbrella' }).click()
  await expect.element(app.getByText('Synthetic')).toBeVisible()
})

test('a photo update shows the actual photo beside the empty space for the old one', async () => {
  const database = await connect()
  await storeMockItems(database, MOCK_ITEMS.slice(0, 1))
  const [shirt] = await readItems(database)
  const photo = await shrinkPicture(mockDrawing('black-coat'))
  if (!shirt || !photo) throw new Error('The shirt or its photo is missing.')
  const items = [{ id: shirt.id, photo: 'new.webp' }]
  const file = zipSync({
    'items.json': strToU8(JSON.stringify({ version: 1, items })),
    'new.webp': await photo.bytes(),
  })

  const app = await openApp('/add')
  await pickPackage(app, new Blob([file]))
  await app.getByRole('link', { name: /^White T-shirt/ }).click()

  const photos = app.getByRole('row', { name: /Photo/ })
  await expect.element(photos.getByText('None')).toBeVisible()
  await expect
    .element(photos.getByRole('img', { name: 'Photo' }))
    .toHaveProperty('naturalWidth', await widthOf(photo))
})

test('Undo brings an item back to the review', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/add')
  await pickPackage(app, await createMockPackage())

  await app.getByRole('link', { name: /^Black boots/ }).click()
  await app.getByRole('button', { name: 'Leave it out' }).click()
  await expect.element(app.getByRole('link', { name: /^Navy baseball cap/ })).toBeVisible()
  await expect.element(app.getByRole('link', { name: /^Black boots/ })).not.toBeInTheDocument()

  await app.getByRole('button', { name: 'Undo' }).click()
  await expect
    .element(app.getByRole('link', { name: 'Black boots Missing: pattern Fill in' }))
    .toBeVisible()
})

test('when its wardrobe is deleted, the review goes on in the open one', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/add')
  await pickPackage(app, await createMockPackage())
  await expect.element(app.getByRole('heading', { name: 'Review 11 items' })).toBeVisible()

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('button', { name: 'City flat, choose another wardrobe' }).click()
  await app.getByRole('link', { name: 'Edit wardrobe' }).click()
  await app.getByRole('button', { name: 'Delete wardrobe' }).click()
  await app.getByRole('button', { name: 'Family home 5 items' }).click()
  await expect.element(app.getByRole('link', { name: 'Rain jacket' })).toBeVisible()

  await app.getByRole('link', { name: 'Add' }).click()
  await app.getByRole('link', { name: 'Continue the review' }).click()
  await app.getByRole('button', { name: /^Save \d+ items$/ }).click()

  await expect.element(app.getByText(/^\d+ items are saved$/)).toBeVisible()
})

test('a file that is not a package is refused', async () => {
  const app = await openApp('/add')

  await pickPackage(app, new Blob(['holiday photos']))

  await expect
    .element(app.getByRole('heading', { name: 'This package can’t be read' }))
    .toBeVisible()
})

type App = Awaited<ReturnType<typeof openApp>>

const pickPackage = (app: App, file: Blob) =>
  app.getByLabelText('Import a package').upload(new File([file], 'package.zip'))

async function widthOf(picture: Blob): Promise<number> {
  const { width } = await createImageBitmap(picture)

  return width
}

const edgesOf = (locator: Locator) => locator.element().getBoundingClientRect()
