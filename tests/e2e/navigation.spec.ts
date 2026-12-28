import { expect, test, type Page } from '@playwright/test'

test('the opening bow tie takes no taps, and goes away', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#opening')).toBeAttached()
  await page.getByRole('link', { name: 'Settings' }).tap()
  await expectScreen(page, 'Settings')

  await expect(page.locator('#opening')).not.toBeAttached()
})

test('a screen takes taps while it is still moving in', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Settings' }).tap()
  await expectScreen(page, 'Settings')

  // Holding the screen in the middle of its way makes the test independent of the speed of the computer.
  const settings = page.getByRole('main')
  await settings.evaluate((main) => {
    for (const animation of main.getAnimations()) animation.pause()
  })
  await page.evaluate(() => document.activeViewTransition?.finished)
  expect(await settings.evaluate((main) => main.getAnimations().length)).toBe(1)

  // A forced tap does not wait for the screen to stop.
  await settings.getByRole('link', { name: 'Today' }).tap({ force: true })
  await expectScreen(page, 'Today')
})

test('Back is animated once, by Android or by the app', async ({ page }) => {
  await page.addInitScript(() => {
    const start = document.startViewTransition.bind(document)
    document.startViewTransition = (update) => {
      performance.mark('animated')
      return start(update)
    }
  })
  const countAnimations = () =>
    page.evaluate(() => performance.getEntriesByName('animated', 'mark').length)

  await page.goto('/')
  await page.getByRole('link', { name: 'Settings' }).tap()
  await expectScreen(page, 'Settings')
  await page.goBack()
  await expectScreen(page, 'Today')
  expect(await countAnimations()).toBe(2)

  await page.goForward()
  await expectScreen(page, 'Settings')
  expect(await countAnimations()).toBe(3)

  await page.evaluate(() => {
    Object.defineProperty(PopStateEvent.prototype, 'hasUAVisualTransition', { value: true })
  })
  await page.goBack()
  await expectScreen(page, 'Today')
  expect(await countAnimations()).toBe(3)
})

async function expectScreen(page: Page, name: string) {
  await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
}
