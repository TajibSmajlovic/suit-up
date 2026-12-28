import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { connect } from './data/database.ts'
import { MOCK_ITEMS } from './data/mock/mock-items.ts'
import { mockId, storeMockItems } from './data/mock/mock-wardrobe.ts'
import { wardrobeSchema } from './domain/wardrobe.ts'
import { openApp } from './open-app.tsx'

beforeEach(async () => {
  await storeNewWardrobe()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 3, 10, 7, 30) })
})

afterEach(() => vi.useRealTimers())

test('after the place is chosen, Today shows the weather for the hours outside', async () => {
  const app = await openApp('/')
  const title = app.getByRole('heading', { level: 1 })

  await app.getByRole('button', { name: 'Choose the place' }).click()
  await app.getByRole('searchbox', { name: 'Town' }).fill('sankt')
  await app.getByRole('button', { name: 'Sankt Georgen Burgenland, Austria' }).click()
  await expect.element(title).toHaveTextContent('3°, rain from 15:00')
  await expect
    .element(app.getByText('Today 8:00 to 18:00, Sankt Georgen. Feels like 3 to 7°.'))
    .toBeVisible()

  await app.getByRole('link', { name: 'Settings' }).click()
  await app.getByRole('combobox', { name: 'From' }).selectOptions('20:00')
  await expect.element(app.getByRole('combobox', { name: 'To' })).toHaveValue('21')
  await app.getByRole('link', { name: 'Today' }).first().click()
  await expect.element(app.getByRole('heading', { name: '4°, rain' })).toBeVisible()
})

test('every wardrobe has the weather of its own place', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/')
  await expect.element(app.getByText(/Vienna/)).toBeVisible()

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('button', { name: 'City flat, choose another wardrobe' }).click()
  await app.getByRole('button', { name: 'Family home 5 items' }).click()
  await app.getByRole('link', { name: 'Today' }).click()
  await expect.element(app.getByText(/Graz/)).toBeVisible()

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('button', { name: 'Family home, choose another wardrobe' }).click()
  await app.getByRole('link', { name: 'Edit wardrobe' }).click()
  await app.getByRole('button', { name: 'Place Graz' }).click()
  await app.getByRole('button', { name: 'Use my location' }).click()
  await app.getByRole('button', { name: 'Save' }).click()
  await app.getByRole('link', { name: 'Today' }).click()
  await expect.element(app.getByText(/Family home\. Feels like/)).toBeVisible()
})

test('without a connection and the location, choosing a place says what to do', async () => {
  const app = await openApp('/', { weather: 'failed' })
  await app.getByRole('button', { name: 'Choose the place' }).click()
  await app.getByRole('button', { name: 'Use my location' }).click()
  await expect.element(app.getByText(/The phone did not say where it is/)).toBeVisible()
  await app.getByRole('searchbox', { name: 'Town' }).fill('graz')
  await expect.element(app.getByText(/The search did not work/)).toBeVisible()
})

test('without a connection, Today shows the last known forecast', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const withPlace = await openApp('/', { weather: 'failed' })
  await expect.element(withPlace.getByText(/There is no forecast/)).toBeVisible()
  await withPlace.unmount()

  const withForecast = await openApp('/', { weather: 'outdated' })
  await expect
    .element(withForecast.getByRole('heading', { level: 1 }))
    .toHaveTextContent('2°, rain from 15:00')
  await expect.element(withForecast.getByText(/This is from 9 April at 17:30/)).toBeVisible()
})

/** As on a phone that opens the app for the first time. */
async function storeNewWardrobe(): Promise<void> {
  const database = await connect()
  await storeMockItems(database, [])
  await Promise.all([database.clear('items'), database.clear('wardrobes')])
  await database.put('wardrobes', wardrobeSchema.parse({ id: mockId('8', 0), name: 'My wardrobe' }))
}
