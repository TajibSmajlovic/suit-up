import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { connect } from '@/data/database.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { storeMockItems } from '@/data/mock/mock-wardrobe.ts'

import { openApp } from './open-app.tsx'

beforeEach(async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 3, 10, 7, 30) })
})

afterEach(() => vi.useRealTimers())

const pieces = {
  name: /shirt|chinos|trousers|boots|shoes|half-zip|sweater|polo|turtleneck|vest|blazer|coat|jacket/i,
}

test('Suit up leads to an outfit from any screen, and Again to another one', async () => {
  const app = await openApp('/wardrobe')
  await app.getByRole('button', { name: 'Suit up' }).click()

  await expect.element(app.getByRole('heading', { name: '2°, rain from 15:00' })).toBeVisible()
  await expect.element(app.getByText(/Only partly waterproof/)).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Brown belt' })).toBeVisible()
  const first = namesOf(app.getByRole('button', pieces))
  expect(first.length).toBeGreaterThan(3)

  await app.getByRole('link', { name: 'History' }).click()
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()
  await expect.poll(() => namesOf(app.getByRole('button', pieces))).toEqual(first)

  await app.getByRole('button', { name: 'Again' }).click()
  await expect.poll(() => namesOf(app.getByRole('button', pieces))).not.toEqual(first)

  const second = namesOf(app.getByRole('button', pieces))
  await app.unmount()
  const reopened = await openApp('/')
  await expect.element(reopened.getByRole('button', { name: 'Again' })).toBeVisible()
  await expect.poll(() => namesOf(reopened.getByRole('button', pieces))).toEqual(second)
})

test('a locked item stays, and the others are replaced or left out', async () => {
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()

  await app.getByRole('button', { name: 'Brown belt' }).click()
  await app.getByRole('button', { name: 'Replace' }).click()
  await expect.element(app.getByText('Nothing else goes with the rest.')).toBeVisible()
  await app.getByRole('button', { name: 'Lock', exact: true }).click()
  await app.getByRole('button', { name: 'Close' }).click()
  await expect.element(app.getByRole('button', { name: 'Brown belt Locked' })).toBeVisible()

  await app.getByRole('button', { name: 'Steel watch' }).click()
  await app.getByRole('button', { name: 'Without' }).click()
  await expect.element(app.getByRole('button', { name: 'Steel watch' })).not.toBeInTheDocument()

  await app.getByRole('button', { name: 'Adjust, 2 set by you' }).click()
  await app.getByRole('button', { name: 'Watch Without' }).click()
  await app.getByRole('button', { name: /^Sunglasses No, there is no sun/ }).click()
  await expect.element(app.getByRole('button', { name: 'Watch Yes, for work' })).toBeVisible()
  await app.getByRole('button', { name: 'Unlock all' }).click()
  await app.getByRole('button', { name: 'Done' }).click()

  await expect.element(app.getByRole('button', { name: 'Steel watch' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Black sunglasses' })).toBeVisible()
  await expect
    .element(app.getByRole('button', { name: 'Brown belt Locked' }))
    .not.toBeInTheDocument()
})

test('another wardrobe says what is missing in it', async () => {
  const app = await openApp('/')

  await app.getByRole('button', { name: 'City flat, choose another wardrobe' }).click()
  await app.getByRole('button', { name: 'Family home 5 items' }).click()

  await expect.element(app.getByText('There is no clean top or bottom for work.')).toBeVisible()
  await expect.element(app.getByRole('link', { name: 'Add clothes' })).toBeVisible()
})

test('in the evening, Suit up is for tomorrow or for going out tonight', async () => {
  vi.setSystemTime(new Date(2026, 3, 10, 19, 30))
  const app = await openApp('/')
  const tomorrow = app.getByRole('button', { name: 'Tomorrow' })
  await expect.element(tomorrow).toHaveAttribute('aria-pressed', 'true')
  await expect.element(app.getByText(/^8:00 to 18:00/)).toBeVisible()

  await app.getByRole('button', { name: 'Tonight' }).click()
  await expect.element(app.getByText(/^19:00 to 24:00/)).toBeVisible()
  await app.getByRole('button', { name: 'Going out' }).click()
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()

  await tomorrow.click()
  await expect.element(app.getByText(/^8:00 to 18:00/)).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Suit up' })).toBeVisible()
})

test('what changes while Suit up waits for the forecast is not lost', async () => {
  const { promise: forecastAfter, resolve: letForecastCome } = Promise.withResolvers<void>()
  const app = await openApp('/', { forecastAfter })
  const goingOut = app.getByRole('button', { name: 'Going out', exact: true })

  await app.getByRole('button', { name: 'Suit up' }).click()
  await goingOut.click()
  letForecastCome()

  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()
  await expect.element(goingOut).toHaveAttribute('aria-pressed', 'true')
})

test('without a forecast it still suggests, and says for what', async () => {
  const app = await openApp('/', { weather: 'failed' })

  await app.getByRole('button', { name: 'Suit up' }).click()

  await expect
    .element(app.getByText('Without a forecast, this is for a dry day at 15°.'))
    .toBeVisible()
})

function namesOf(buttons: { elements: () => Element[] }): string[] {
  return buttons.elements().map((button) => button.textContent)
}
