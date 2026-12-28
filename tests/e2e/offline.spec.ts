import { expect, test } from '@playwright/test'

test('after the first visit the whole app opens without a connection', async ({
  context,
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)

  // A cold start on a screen the phone has not opened yet.
  await page.goto('/history')
  await expect(page.getByRole('heading', { name: 'History', exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Wardrobe' }).click()
  await expect(page.getByRole('heading', { name: 'Your wardrobe is empty' })).toBeVisible()
})

test('the forecast can be reached from the production build, and stays without a connection', async ({
  context,
  page,
}) => {
  await context.route('https://geocoding-api.open-meteo.com/**', (route) =>
    route.fulfill({
      json: { results: [{ id: 1, name: 'Vienna', latitude: 48.21, longitude: 16.37 }] },
    }),
  )
  await context.route('https://api.open-meteo.com/**', (route) =>
    route.fulfill({ json: createForecast() }),
  )

  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.getByRole('button', { name: 'Choose the place' }).click()
  await page.getByRole('searchbox', { name: 'Town' }).fill('Vienna')
  await page.getByRole('button', { name: 'Vienna' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('7°, sunny')

  await context.unrouteAll()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('7°, sunny')
})

/** Three days with the same weather in every hour. */
function createForecast() {
  const hours = Array.from({ length: 72 }, (_, hour) => hour)
  const always = (value: number) => hours.map(() => value)
  const midnight = new Date().setHours(0, 0, 0, 0) / 1000

  return {
    utc_offset_seconds: new Date().getTimezoneOffset() * -60,
    hourly: {
      time: hours.map((hour) => midnight + hour * 3600),
      apparent_temperature: always(7),
      precipitation: always(0),
      weather_code: always(0),
      cloud_cover: always(0),
      is_day: always(1),
    },
  }
}
