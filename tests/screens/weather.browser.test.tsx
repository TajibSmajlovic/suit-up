import { expect, test } from 'vitest'
import type { RenderResult } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'

import { connect } from '@/data/database.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { storeMockItems } from '@/data/mock/mock-wardrobe.ts'

import { startInTheMorning } from './fixtures.ts'
import { openApp } from './open-app.tsx'

startInTheMorning()

/** The card behind the weather, which names its place. */
async function placeOf(app: RenderResult, name: string) {
  await app.getByRole('button', { name: /^-?\d+°/ }).click()

  return app.getByRole('dialog', { name })
}

const placeStep = { name: 'Choose the place To dress for its weather' }

test('after the place is chosen, Today shows the weather for the hours outside', async () => {
  const app = await openApp('/')

  await app.getByRole('button', placeStep).click()
  const town = app.getByRole('searchbox', { name: 'Town' })
  const result = app.getByRole('button', { name: 'Sankt Georgen Burgenland, Austria' })
  await town.fill('sankt')
  await expect.element(result).toBeVisible()
  await town.fill('s')
  await expect.element(result).not.toBeInTheDocument()
  await town.fill('sankt')
  await result.click()
  await expect.element(app.getByRole('heading', { name: '3°, rain from 15:00' })).toBeVisible()
  await expect.element(app.getByRole('button', placeStep)).not.toBeInTheDocument()
  await expect.element(app.getByRole('link', { name: /^Add clothes/ })).toBeVisible()

  await app.getByRole('button', { name: /^3°/ }).click()
  await expect.element(app.getByText('Today 8:00 to 18:00, feels like 3 to 7°')).toBeVisible()
  await expect.element(app.getByRole('dialog', { name: /^Sankt Georgen/ })).toBeVisible()
  await expect
    .element(app.getByRole('link', { name: 'Weather data by Open-Meteo.com' }))
    .toHaveAttribute('href', 'https://open-meteo.com/')
  await expect
    .element(app.getByRole('link', { name: 'CC BY 4.0' }))
    .toHaveAttribute('href', 'https://open-meteo.com/en/licence')
  await expect
    .element(app.getByRole('link', { name: 'Towns by GeoNames' }))
    .toHaveAttribute('href', 'https://www.geonames.org/')
  await userEvent.keyboard('{Escape}')

  await app.getByRole('link', { name: 'Settings' }).click()
  await app.getByRole('combobox', { name: 'From' }).selectOptions('20:00')
  await expect.element(app.getByRole('combobox', { name: 'To' })).toHaveValue('21')
  await app.getByRole('link', { name: 'Back' }).click()
  await expect.element(app.getByRole('heading', { name: '4°, rain' })).toBeVisible()
})

test('with clothes and no place, the place is chosen where the weather will be', async () => {
  const db = await connect()
  await storeMockItems(db, MOCK_ITEMS)
  const wardrobes = await db.getAll('wardrobes')
  await Promise.all(wardrobes.map(({ id, name }) => db.put('wardrobes', { id, name })))
  const app = await openApp('/')

  await app.getByRole('button', { name: 'Weather Choose place' }).click()
  await app.getByRole('searchbox', { name: 'Town' }).fill('sankt')
  await app.getByRole('button', { name: 'Sankt Georgen Burgenland, Austria' }).click()
  await expect.element(app.getByRole('button', { name: /^3°/ })).toBeVisible()
})

test('every wardrobe has the weather of its own place', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const app = await openApp('/')
  await expect.element(await placeOf(app, 'Vienna')).toBeVisible()

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('button', { name: 'City flat, choose another wardrobe' }).click()
  await app.getByRole('button', { name: 'Family home 5 items' }).click()
  await app.getByRole('link', { name: 'Today' }).click()
  await expect.element(await placeOf(app, 'Graz')).toBeVisible()

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('button', { name: 'Family home, choose another wardrobe' }).click()
  await app.getByRole('link', { name: 'Edit wardrobe' }).click()
  await app.getByRole('button', { name: 'Place Graz' }).click()
  await app.getByRole('button', { name: 'Use my location' }).click()
  await app.getByRole('button', { name: 'Save' }).click()
  await app.getByRole('link', { name: 'Today' }).click()
  await expect.element(await placeOf(app, 'Family home')).toBeVisible()
})

test('without a connection and the location, choosing a place says what to do', async () => {
  const app = await openApp('/', { weather: 'failed' })
  await app.getByRole('button', placeStep).click()
  await app.getByRole('button', { name: 'Use my location' }).click()
  await expect.element(app.getByText(/Couldn’t get your location/)).toBeVisible()
  await app.getByRole('searchbox', { name: 'Town' }).fill('graz')
  await expect.element(app.getByText(/The search didn’t work/)).toBeVisible()
})

test('without a connection, Today shows the last known forecast', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  const withPlace = await openApp('/', { weather: 'failed' })
  await withPlace.getByRole('button', { name: /^No forecast/ }).click()
  await expect.element(withPlace.getByText(/Couldn’t get the forecast/)).toBeVisible()
  await withPlace.unmount()

  const withForecast = await openApp('/', { weather: 'outdated' })
  await expect
    .element(withForecast.getByRole('heading', { name: '2°, rain from 15:00' }))
    .toBeVisible()
  await withForecast.getByRole('button', { name: /Old forecast/ }).click()
  await expect.element(withForecast.getByText(/From 9 April at 17:30/)).toBeVisible()
})
