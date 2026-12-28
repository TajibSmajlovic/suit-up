import { readFileSync } from 'node:fs'

import { expect, test } from '@playwright/test'
import { strToU8, zipSync } from 'fflate'

const SCRIPT_IN_A_NAME = '<img src=x onerror="document.title = `it ran`">'

test('a package can be imported, and nothing foreign can run', async ({ page }) => {
  const blocked: string[] = []
  await page.exposeFunction('reportBlocked', (directive: string) => blocked.push(directive))
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', ({ effectiveDirective }) => {
      void Reflect.get(window, 'reportBlocked')(effectiveDirective)
    })
  })

  await page.goto('/add')
  await page.locator('input[type=file]').setInputFiles({
    name: 'package.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(createPackage(SCRIPT_IN_A_NAME)),
  })
  await page.getByRole('button', { name: 'Save 1 item' }).click()
  await expect(page.getByRole('link', { name: SCRIPT_IN_A_NAME })).toBeVisible()
  await expect(page.locator('main img')).not.toHaveJSProperty('naturalWidth', 0)
  expect(blocked).toEqual([])

  // What would happen if a text ever did get into the page as code.
  await page.evaluate((html) => {
    document.body.insertAdjacentHTML('beforeend', html)
    document.body.append(
      Object.assign(document.createElement('script'), { textContent: 'document.title = "it ran"' }),
    )
    void fetch('https://example.com').catch(() => undefined)
  }, SCRIPT_IN_A_NAME)
  await expect
    .poll(() => blocked.toSorted())
    .toEqual(['connect-src', 'script-src-attr', 'script-src-elem'])
  await expect(page).not.toHaveTitle('it ran')
})

function createPackage(name: string): Uint8Array {
  const item = {
    name,
    type: 'belt',
    primaryColor: 'brown',
    pattern: 'solid',
    formality: 3,
    occasions: ['work'],
    drawing: 'images/belt.png',
  }

  return zipSync({
    'items.json': strToU8(JSON.stringify({ version: 1, items: [item] })),
    'images/belt.png': readFileSync('public/icon-192.png'),
  })
}
