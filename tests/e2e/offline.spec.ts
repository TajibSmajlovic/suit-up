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
