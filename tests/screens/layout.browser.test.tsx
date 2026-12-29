import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'

import { connect } from '@/data/database.ts'
import { readItems, storeItems } from '@/data/items.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { storeMockItems } from '@/data/mock/mock-wardrobe.ts'
import { ITEM_TYPES } from '@/domain/item-types.ts'
import { itemSchema, type ImageId, type Item } from '@/domain/item.ts'

import { openApp } from './open-app.tsx'

const LONG_NAME = 'Extraordinarilylongword coat with geometric stripes and a hood'

beforeEach(async () => {
  const db = await connect()
  await storeMockItems(db, MOCK_ITEMS)
  const items = (await readItems(db)).map((item) =>
    // The figure wears no photos, so this is the outfit on its rails.
    itemSchema.parse({ ...item, figure: undefined, name: `${item.name} ${LONG_NAME}` }),
  )
  const pictures = await Promise.all(
    items.map(async (item) => [item.drawingId, await cutOutOf(item)] as const),
  )
  await storeItems(db, items, new Map<ImageId, Blob>(pictures))
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 3, 10, 7, 30) })
})

afterEach(async () => {
  vi.useRealTimers()
  await page.viewport(384, 832)
})

test.for([
  { width: 384, height: 832 },
  { width: 1440, height: 900 },
])('wide pictures and long names stay in their column, $width wide', async (size) => {
  await page.viewport(size.width, size.height)
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()
  await expect.poll(picturesShown).toBeGreaterThan(5)
  expect(whatSticksOut()).toEqual([])

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await expect.element(app.getByRole('heading', { name: 'Tops' })).toBeVisible()
  await expect.poll(picturesShown).toBeGreaterThan(5)
  expect(whatSticksOut()).toEqual([])
})

/** In the shapes that cut-out photos have, which are wider than the drawings of the mock clothes. */
async function cutOutOf({ type }: Item): Promise<Blob> {
  const { section } = ITEM_TYPES[type]
  const [width, height] =
    section === 'bottoms' ? [300, 1000] : section === 'footwear' ? [1000, 700] : [1000, 950]
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d')
  context?.fillRect(width * 0.05, 0, width * 0.9, height)

  return canvas.convertToBlob({ type: 'image/webp' })
}

function picturesShown() {
  return [...document.querySelectorAll('main li img')].filter(
    (picture) => picture.getBoundingClientRect().width > 0,
  ).length
}

/**
 * Pictures and names that reach beyond their column, or beyond the padding of the screen. The faded clothes beside
 * an outfit are left out, because they run off the phone on purpose.
 */
function whatSticksOut(): string[] {
  const main = document.querySelector('main')
  if (!main) throw new Error('There is no screen.')
  const { paddingLeft, paddingRight } = getComputedStyle(main)
  const screen = main.getBoundingClientRect()
  const left = screen.left + Number.parseFloat(paddingLeft)
  const right = screen.right - Number.parseFloat(paddingRight)

  return [...main.querySelectorAll('li img, li span:not(.sr-only)')].flatMap((element) => {
    if (element.closest('[aria-hidden]')) return []
    const column = element.closest('li')?.getBoundingClientRect()
    const box = element.getBoundingClientRect()
    if (!column || box.width === 0) return []
    const isInside =
      box.left >= Math.max(left, column.left) - 1 && box.right <= Math.min(right, column.right) + 1

    return isInside ? [] : [`${element.tagName} ${element.textContent}`]
  })
}
