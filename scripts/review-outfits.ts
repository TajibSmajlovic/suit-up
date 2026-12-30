/** Replay the winter review in a fresh browser using a local copy of the wardrobe. */
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { chromium, expect, type Page } from '@playwright/test'
import { preview } from 'vite'

const backup = process.argv[2]
if (!backup) throw new Error('Usage: pnpm review:outfits <path-to-backup.zip> [--all]')
const allOccasions = process.argv.includes('--all')
const output = await mkdtemp(join(tmpdir(), 'suitup-outfits-'))
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })

try {
  const baseURL = server.resolvedUrls?.local[0]
  if (!baseURL) throw new Error('No local preview address.')
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({
      baseURL,
      viewport: { width: 2000, height: 1186 },
      timezoneId: 'Europe/Vienna',
      locale: 'en-GB',
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    })
    await prepare(page, backup)
    if (allOccasions) {
      await review(page, 'Work', join(output, 'work'))
      await review(page, 'Going out', join(output, 'going-out'))
      await review(page, 'Casual', join(output, 'casual'))
    } else {
      await review(page, 'Work', output)
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}

async function prepare(page: Page, file: string) {
  await page.clock.setFixedTime(new Date('2026-12-28T20:39:00+01:00'))
  await page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ json: winter() }))
  await page.goto('/settings')
  await page.locator('input[type=file]').setInputFiles(file)
  await page.getByRole('button', { name: 'Replace', exact: true }).click({ timeout: 30_000 })
  await expect(page.getByText(/items are back/)).toBeVisible({ timeout: 30_000 })
  await page.goto('/')

  await page.getByRole('button', { name: 'Tomorrow', exact: true }).click()
  await page
    .getByRole('region', { name: 'Today' })
    .getByRole('button', { name: /^Night/ })
    .click()
  await page.getByRole('button', { name: /^−2°/ }).click()
  await expect(page.getByRole('dialog')).toContainText(
    'Tonight 20:00 to 24:00, feels like −2 to −1°',
  )
  await page.keyboard.press('Escape')
}

async function review(page: Page, occasion: string, directory: string) {
  await mkdir(directory, { recursive: true })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button(occasion).click()
  await expect(button(occasion)).toHaveAttribute('aria-pressed', 'true')
  await button('Suit up').click()
  const labels = page.locator('main ul.reveal li button')
  await expect(labels.first()).toBeVisible()
  await expect(button('Again')).toBeVisible()

  async function capture(index: number) {
    const previous = await labels.allTextContents()
    await button('Again').click()
    await expect.poll(() => labels.allTextContents()).not.toEqual(previous)
    await expect(labels.first()).toBeVisible()
    await expect(page.locator('[data-rolling]')).toHaveCount(0)
    await expect(button('Again')).toBeVisible()
    const items = await labels.allTextContents()
    expect(items).not.toEqual(previous)
    await page.evaluate(async () => {
      await document.fonts.ready
      const layers = document.querySelectorAll<SVGImageElement>('main svg image[href]')
      await Promise.all(
        Array.from(layers, (layer) => {
          const image = new Image()
          image.src = layer.href.baseVal
          return image.decode()
        }),
      )
    })
    const path = join(directory, String(index).padStart(2, '0') + '.png')
    await page.screenshot({ path, animations: 'disabled' })
    return items
  }

  const results: string[][] = []
  for (let index = 1; index <= 50; index++) {
    results.push(await capture(index)) // oxlint-disable-line no-await-in-loop -- Each tap depends on the previous outfit.
  }
  await writeFile(join(directory, 'outfits.json'), JSON.stringify(results, null, 2))
  console.log(`Saved 50 outfits for ${occasion} in ${directory}`)
}

function winter() {
  const start = Date.parse('2026-12-28T00:00:00+01:00') / 1000
  const hours = Array.from({ length: 72 }, (_, index) => index)
  return {
    utc_offset_seconds: 3600,
    hourly: {
      time: hours.map((hour) => start + hour * 3600),
      apparent_temperature: hours.map((hour) => (hour % 24 < 22 ? -1 : -1.8)),
      precipitation: hours.map(() => 0),
      weather_code: hours.map(() => 3),
      cloud_cover: hours.map(() => 100),
      is_day: hours.map(() => 0),
    },
  }
}
