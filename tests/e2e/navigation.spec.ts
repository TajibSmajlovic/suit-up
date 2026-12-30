import { expect, test, type Page } from '@playwright/test'

test('nothing shows before the key of the opening has landed, but the screen takes taps', async ({
  page,
}) => {
  // Time stands still, so the key stays in the air.
  const client = await page.context().newCDPSession(page)
  await client.send('Animation.enable')
  await client.send('Animation.setPlaybackRate', { playbackRate: 0 })
  await page.goto('/')
  await expect(page.locator('#opening')).toHaveClass('is-landing')
  await expect(page.getByRole('main')).toHaveCSS('opacity', '0')

  await page.getByRole('link', { name: 'Settings' }).tap()
  await expectScreen(page, 'Settings')
  await expect(page.locator('#opening')).toBeAttached()

  await client.send('Animation.setPlaybackRate', { playbackRate: 1 })
  await expect(page.locator('#opening')).not.toBeAttached()
  await expect(page.locator('[data-bow-tie]')).toBeVisible()
  await expect(page.getByRole('main')).toHaveCSS('opacity', '1')
})

test('Today fits above the navigation bar of Android', async ({ page }) => {
  await page.goto('/settings')
  await page
    .getByLabel('Restore')
    .and(page.locator('input'))
    .setInputFiles('src/data/old-backups/version-6.zip')
  await page.getByRole('button', { name: 'Replace' }).tap()
  await expect(page.getByText('items are back')).toBeVisible()
  // Opened from the home screen, because the opening moves it into place.
  await page.goto('/')
  await expect(page.locator('#opening')).not.toBeAttached()
  await expect(page.getByRole('button', { name: 'Suit up' })).toBeVisible()

  const client = await page.context().newCDPSession(page)
  await client.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 48 } })
  await expect(page.getByRole('navigation')).toHaveCSS('height', '160px')
  const hidden = () =>
    page.evaluate(
      () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
    )
  await expect.poll(hidden).toBe(0)
})

test('a screen takes taps while it is still moving in', async ({ page }) => {
  await holdAnimations(page, 'main')
  await page.goto('/')
  // It moves the screen too.
  await expect(page.locator('#opening')).not.toBeAttached()
  await expect
    .poll(() => page.getByRole('main').evaluate((main) => main.getAnimations().length))
    .toBe(0)
  const gear = page.getByRole('link', { name: 'Settings' })
  const target = await gear.boundingBox()
  await gear.tap()
  await expectScreen(page, 'Settings')

  const settings = page.getByRole('main')
  await page.evaluate(() => document.activeViewTransition?.finished)
  expect(await settings.evaluate((main) => main.getAnimations().length)).toBe(1)

  const back = settings.getByRole('link', { name: 'Back' })
  expect(await back.boundingBox()).toEqual(target)
  await back.tap({ force: true })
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

/**
 * Stops these elements as soon as they start to move. A test about something that moves then has all the
 * time it needs, on a slow computer too.
 */
async function holdAnimations(page: Page, selector: string) {
  await page.addInitScript((held) => {
    document.addEventListener('animationstart', ({ target }) => {
      if (!(target instanceof Element) || !target.matches(held)) return
      for (const animation of target.getAnimations({ subtree: true })) animation.pause()
    })
  }, selector)
}

async function expectScreen(page: Page, name: string) {
  await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
}
