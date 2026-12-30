import { expect, test, type Page } from '@playwright/test'

const DRAWING = 'src/assets/drawings/wool-hat.svg'

test('an item entered by hand comes back from a backup in another browser', async ({
  browser,
  page,
}) => {
  await enterHat(page)
  const width = await widthOfPicture(page)
  expect(width).toBeGreaterThan(100)

  await page.goto('/settings')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save a backup' }).tap()
  const backup = await (await download).path()

  const otherContext = await browser.newContext()
  const otherPage = await otherContext.newPage()
  await otherPage.goto('/settings')
  await otherPage.locator('input[type=file]').setInputFiles(backup)
  await otherPage.getByRole('button', { name: 'Replace' }).click()
  await expect(otherPage.getByText('1 item is back')).toBeVisible()

  await otherPage.getByRole('link', { name: 'Wardrobe' }).click()
  await otherPage.getByRole('link', { name: 'Crvena kapa' }).click()
  await expect(otherPage.getByText('Work, Casual')).toBeVisible()
  expect(await widthOfPicture(otherPage)).toBe(width)
})

/** The main button leads through everything that an item needs. */
async function enterHat(page: Page) {
  const mainButton = (name: string) => page.getByRole('button', { name, exact: true })
  const choose = (value: string) =>
    page.getByRole('dialog').getByRole('button', { name: value, exact: true }).tap()

  await page.goto('/add/item')
  await mainButton('Add a picture').tap()
  await page.locator('input[type=file]:not([capture])').first().setInputFiles(DRAWING)
  await mainButton('Enter a name').tap()
  await page.getByLabel('Name').fill('Crvena kapa')
  await mainButton('Choose a type').tap()
  await choose('Hat')
  await mainButton('Choose a color').tap()
  await choose('Red')
  await mainButton('Choose the warmth').tap()
  await choose('Warm')
  await mainButton('Choose the formality').tap()
  await page.getByRole('dialog').getByRole('button', { name: 'Smart casual' }).tap()
  await mainButton('Choose the occasions').tap()
  await choose('Work')
  await choose('Casual')
  await choose('Done')
  await mainButton('Save').tap()

  await expect(page.getByRole('heading', { name: 'Crvena kapa' })).toBeVisible()
}

/** The width of the stored file. */
async function widthOfPicture(page: Page): Promise<number> {
  const picture = page.getByRole('main').getByRole('presentation')
  await expect(picture).not.toHaveJSProperty('naturalWidth', 0)

  return picture.evaluate((image: HTMLImageElement) => image.naturalWidth)
}
