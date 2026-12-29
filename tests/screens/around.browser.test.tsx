import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { connect } from '@/data/database.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { mockId, storeMockItems } from '@/data/mock/mock-wardrobe.ts'

import { openApp } from './open-app.tsx'

beforeEach(async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 3, 10, 7, 30) })
})

afterEach(() => vi.useRealTimers())

test('an item gets an outfit around it, and Previous leads back', async () => {
  const app = await openApp('/')
  const previous = app.getByRole('button', { name: 'Previous outfit' })
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Brown belt' })).toBeVisible()
  await expect.element(previous).not.toBeInTheDocument()
  const first = outfitShown()
  expect(first.length).toBeGreaterThan(5)

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('link', { name: 'Burgundy sweater' }).click()
  await app.getByRole('button', { name: 'Suit up with this' }).click()

  const sweater = app.getByRole('button', { name: 'Burgundy sweater Locked' })
  await expect.element(sweater).toBeVisible()
  const around = outfitShown()
  await app.getByRole('button', { name: 'Again' }).click()
  await expect.poll(outfitShown).not.toEqual(around)
  await expect.element(sweater).toBeVisible()

  await previous.click()
  await expect.element(sweater).toBeVisible()
  await previous.click()
  await expect.element(app.getByRole('button', { name: 'Adjust', exact: true })).toBeVisible()
  await expect.poll(outfitShown).toEqual(first)
})

test('an item for another occasion changes the occasion, and says so', async () => {
  const app = await openApp('/wardrobe')
  await app.getByRole('link', { name: 'White sneakers' }).click()
  await app.getByRole('button', { name: 'Suit up with this' }).click()

  await expect
    .element(app.getByText('“White sneakers” isn’t for work, so this is for going out.'))
    .toBeVisible()
  await expect
    .element(app.getByRole('button', { name: 'Going out', exact: true }))
    .toHaveAttribute('aria-pressed', 'true')
  await expect.element(app.getByRole('button', { name: 'White sneakers Locked' })).toBeVisible()
})

test('when nothing goes with an item, its page stays open and says why', async () => {
  const withoutBottoms = MOCK_ITEMS.filter(({ type }) => type !== 'trousers' && type !== 'jeans')
  await storeMockItems(await emptyDatabase(), withoutBottoms)
  const app = await openApp('/wardrobe')
  await app.getByRole('link', { name: 'White sneakers' }).click()
  await app.getByRole('button', { name: 'Suit up with this' }).click()

  await expect.element(app.getByText('No clean bottom for going out.')).toBeVisible()
  await expect.element(app.getByRole('heading', { name: 'White sneakers' })).toBeVisible()

  await app.getByRole('link', { name: 'Today' }).last().click()
  await expect
    .element(app.getByRole('button', { name: 'Work', exact: true }))
    .toHaveAttribute('aria-pressed', 'true')
})

test('only a clean item of the open wardrobe can be suited up with', async () => {
  const app = await openApp('/wardrobe')
  const button = app.getByRole('button', { name: 'Suit up with this' })
  await app.getByRole('link', { name: 'Burgundy sweater' }).click()
  await expect.element(button).toBeVisible()
  await app.getByRole('button', { name: 'To the laundry' }).click()
  await expect.element(button).not.toBeInTheDocument()
  await app.getByRole('button', { name: 'Mark as clean' }).click()
  await expect.element(button).toBeVisible()
  await app.unmount()

  const jeans = MOCK_ITEMS.findIndex(({ name }) => name === 'Blue jeans')
  const elsewhere = await openApp(`/wardrobe/${mockId('a', jeans)}`)
  await expect
    .element(elsewhere.getByText('In Family home. Open that wardrobe to suit up with this.'))
    .toBeVisible()
  await expect
    .element(elsewhere.getByRole('button', { name: 'Suit up with this' }))
    .not.toBeInTheDocument()
})

async function emptyDatabase() {
  const database = await connect()
  await database.clear('items')

  return database
}

/** The names beside the figure. */
const outfitShown = () =>
  [...document.querySelectorAll('main ul:has(+ svg) button, main svg + ul button')].map(
    (button) => button.textContent,
  )
