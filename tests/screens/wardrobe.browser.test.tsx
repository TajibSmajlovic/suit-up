import { expect, test } from 'vitest'

import { connect } from '@/data/database.ts'
import { readItems } from '@/data/items.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { storeMockItems } from '@/data/mock/mock-wardrobe.ts'

import { openApp } from './open-app.tsx'

test('the wardrobe lists stored items by section, with their drawing and status', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)

  const app = await openApp('/wardrobe')
  const tops = app.getByRole('region', { name: 'Tops' })
  const halfZip = tops.getByRole('listitem').filter({ hasText: 'Green half-zip' })
  const sweater = tops.getByRole('listitem').filter({ hasText: 'Navy merino sweater' })

  await expect.element(halfZip).toBeVisible()
  await expect.element(sweater.getByText('Laundry')).toBeVisible()

  const drawing = halfZip.getByRole('presentation')
  await expect.poll(() => widthOf(drawing.element())).toBeGreaterThan(100)
})

test('Going out and Casual keep the occasions saved on existing clothes', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/wardrobe')
  const shirt = app.getByRole('link', { name: 'Light blue shirt' })
  const jacket = app.getByRole('link', { name: 'Rain jacket' })

  await app.getByRole('link', { name: 'Casual', exact: true }).click()
  await expect.element(shirt).not.toBeInTheDocument()
  await expect.element(jacket).toBeVisible()
  await app.getByRole('link', { name: 'Going out', exact: true }).click()
  await expect.element(jacket).not.toBeInTheDocument()
  await shirt.click()
  await expect.element(app.getByText('Work, Going out')).toBeVisible()
})

test('an item sent to the laundry is found with a filter', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/wardrobe')

  await app.getByRole('link', { name: 'Rain jacket' }).click()
  await app.getByRole('button', { name: 'To the laundry' }).click()
  await expect.element(app.getByRole('button', { name: 'Mark as clean' })).toBeVisible()
  await app.getByRole('link', { name: 'Wardrobe' }).first().click()

  await app.getByRole('link', { name: 'Filters' }).click()
  await app.getByRole('button', { name: 'Green', exact: true }).click()
  await app.getByRole('button', { name: 'Laundry' }).click()
  await app.getByRole('link', { name: 'Show 1 item' }).click()

  await expect.element(app.getByRole('link', { name: 'Rain jacket Laundry' })).toBeVisible()
  await expect.element(app.getByRole('link', { name: 'Green half-zip' })).not.toBeInTheDocument()

  await app.getByRole('link', { name: 'Remove the filter Green' }).click()
  await app.getByRole('link', { name: 'Remove the filter Laundry' }).click()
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

function widthOf(image: Element): number {
  return image instanceof HTMLImageElement ? image.naturalWidth : 0
}

async function storedGraphicOf(name: string) {
  const items = await readItems(await connect())

  return items.find((item) => item.name === name)?.hasGraphic
}

test('a sweater keeps its neckline and thickness after saving, and can go back to automatic', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/wardrobe')
  const press = (name: string | RegExp) => app.getByRole('button', { name }).click()
  const edit = app.getByRole('link', { name: 'Edit' })
  await app.getByRole('link', { name: 'Burgundy sweater' }).click()
  await edit.click()
  await press(/Neckline/)
  await press('Button neck')
  await press(/Thickness/)
  await press('Thin')
  await press('Save')
  await edit.click()
  await expect.element(app.getByRole('button', { name: /Thickness.*Thin/ })).toBeVisible()
  await press(/Neckline.*Button neck/)
  await app.getByRole('dialog').getByRole('button', { name: 'Automatic' }).click()
  await press('Save')
  await edit.click()
  await expect.element(app.getByRole('button', { name: /Neckline.*Automatic/ })).toBeVisible()
})
