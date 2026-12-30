import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { page } from 'vitest/browser'

import { connect } from '@/data/database.ts'
import { readItems, storeItems } from '@/data/items.ts'
import { MOCK_ITEMS, type MockItem } from '@/data/mock/mock-items.ts'
import { storeMockItems } from '@/data/mock/mock-wardrobe.ts'
import { itemSchema } from '@/domain/item.ts'

import { openApp } from './open-app.tsx'

const LONG_NAME = 'Extraordinarilylongword coat with geometric stripes and a hood'

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 3, 10, 7, 30) }))
afterEach(() => vi.useRealTimers())

test('the figure wears the whole outfit, and a tap on a piece opens it', async () => {
  const app = await suitUp(MOCK_ITEMS)

  await expect.poll(() => picturesOnFigure()).toBeGreaterThan(5)
  await expect.element(app.getByRole('heading', { name: 'Accessories' })).not.toBeInTheDocument()

  const boots = figure()?.querySelector('image')
  if (!boots) throw new Error('The figure is naked.')
  const { left, top, width, height } = boots.getBoundingClientRect()
  boots.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      clientX: left + width / 2,
      clientY: top + height / 2,
    }),
  )
  await expect.element(app.getByRole('button', { name: 'Replace' })).toBeVisible()
  await expect.element(app.getByRole('dialog', { name: 'Brown shoes' })).toBeVisible()
})

test('the real photo of a piece is one tap away, and stays chosen for the next piece', async () => {
  const app = await suitUp(MOCK_ITEMS, { withPhotos: ['Brown shoes', 'Brown belt'] })

  await app.getByRole('button', { name: 'Brown shoes' }).click()
  const photo = app.getByRole('button', { name: 'Photo', exact: true })
  await expect.element(photo).toHaveAttribute('aria-pressed', 'false')
  await photo.click()
  await expect.element(app.getByRole('button', { name: 'Show the drawing' })).toBeVisible()
  await app.getByRole('button', { name: 'Close' }).click()
  await expect.element(app.getByRole('dialog')).not.toBeInTheDocument()

  await app.getByRole('button', { name: 'Brown belt' }).click()
  await expect.element(app.getByRole('dialog', { name: 'Brown belt' })).toBeVisible()
  await expect.element(photo).toHaveAttribute('aria-pressed', 'true')
  await app.getByRole('button', { name: 'Show the drawing' }).click()
  await expect.element(photo).toHaveAttribute('aria-pressed', 'false')
  await app.getByRole('button', { name: 'Close' }).click()
  await expect.element(app.getByRole('dialog')).not.toBeInTheDocument()

  await app.getByRole('button', { name: 'Steel watch' }).click()
  await expect.element(app.getByRole('dialog', { name: 'Steel watch' })).toBeVisible()
  await expect.element(photo).not.toBeInTheDocument()
})

test('an accessory that is only a photo stays below the figure', async () => {
  const app = await suitUp(
    MOCK_ITEMS.map((item) => (item.type === 'belt' ? { ...item, isPhoto: true } : item)),
  )

  await expect.element(app.getByRole('heading', { name: 'Accessories' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Brown belt' })).toBeVisible()
  expect(figure()).not.toBeNull()
})

test('an outfit with a piece that is only a photo stays on its rails', async () => {
  const app = await suitUp(
    MOCK_ITEMS.map((item) =>
      item.type === 'shoes' || item.type === 'boots' || item.type === 'sneakers'
        ? { ...item, isPhoto: true }
        : item,
    ),
  )

  await expect.element(app.getByRole('button', { name: 'Brown shoes' })).toBeVisible()
  expect(figure()).toBeNull()
})

test.for([
  { width: 384, height: 832 },
  { width: 384, height: 744 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
])('a hat fits below the button for the day on $width × $height', async (size) => {
  onTestFinished(() => page.viewport(384, 832))
  await page.viewport(size.width, size.height)
  const app = await suitUp(MOCK_ITEMS)
  const label = app.getByRole('main').getByText('Today', { exact: true })
  const button = label.element().getBoundingClientRect()
  const head = figure()?.querySelector('.mannequin path')?.getBoundingClientRect()

  // A hat stands up to 10 px above the head.
  expect(head?.top).toBeGreaterThan(button.bottom + 10)
})

test('long names stay on the phone and never cover each other', async () => {
  const app = await suitUp(MOCK_ITEMS, { addedName: LONG_NAME })
  await expect.element(app.getByRole('button', { name: /^Brown shoes/ })).toBeVisible()

  const main = document.querySelector('main')?.getBoundingClientRect()
  if (!main) throw new Error('There is no screen.')
  const columns = [...document.querySelectorAll('ul:has(+ svg), svg + ul')].map((column) =>
    [...column.querySelectorAll('button')].map((name) => name.getBoundingClientRect()),
  )
  expect(columns.flat().length).toBeGreaterThan(5)
  for (const names of columns) {
    for (const [index, name] of names.entries()) {
      expect(name.left).toBeGreaterThanOrEqual(main.left)
      expect(name.right).toBeLessThanOrEqual(main.right)
      expect(name.height).toBeGreaterThanOrEqual(48)
      expect(name.top).toBeGreaterThanOrEqual(names[index - 1]?.bottom ?? 0)
    }
  }
})

type Changes = { addedName?: string; withPhotos?: readonly string[] }

async function suitUp(items: readonly MockItem[], { addedName, withPhotos = [] }: Changes = {}) {
  const database = await connect()
  await storeMockItems(database, items)
  if (addedName) {
    const renamed = (await readItems(database)).map((item) =>
      itemSchema.parse({ ...item, name: `${item.name} ${addedName}` }),
    )
    await storeItems(database, renamed)
  }

  for (const item of await readItems(database)) {
    if (!withPhotos.includes(item.name)) continue
    // oxlint-disable-next-line no-await-in-loop -- There are two of them.
    await storeItems(database, [{ ...item, photoId: item.drawingId }])
  }

  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()

  return app
}

const figure = () => document.querySelector('main ul + svg')

const picturesOnFigure = () => figure()?.querySelectorAll('image').length ?? 0
