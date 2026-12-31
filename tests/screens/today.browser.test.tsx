import { beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { connect } from '@/data/database.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { storeMockItems } from '@/data/mock/mock-wardrobe.ts'

import { startInTheMorning } from './fixtures.ts'
import { openApp } from './open-app.tsx'

startInTheMorning()
beforeEach(async () => storeMockItems(await connect(), MOCK_ITEMS))

const pieces = {
  name: /shirt|chinos|trousers|boots|shoes|half-zip|sweater|polo|turtleneck|vest|blazer|coat|jacket/i,
}

test('Suit up leads to an outfit from any screen, and Again to another one', async () => {
  const app = await openApp('/wardrobe')
  await app.getByRole('button', { name: 'Suit up' }).click()

  await expect.element(app.getByRole('heading', { name: '2°, rain from 15:00' })).toBeVisible()
  await expect.element(app.getByText('Partly waterproof', { exact: true })).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Brown belt' })).toBeVisible()
  const first = namesOf(app.getByRole('button', pieces))
  expect(first.length).toBeGreaterThan(3)

  await app.getByRole('link', { name: 'History' }).click()
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()
  await expect.poll(() => namesOf(app.getByRole('button', pieces))).toEqual(first)

  await app.getByRole('button', { name: 'Again' }).click()
  await expect.poll(() => namesOf(app.getByRole('button', pieces))).not.toEqual(first)

  const second = namesOf(app.getByRole('button', pieces))
  await app.unmount()
  const reopened = await openApp('/')
  await expect.element(reopened.getByRole('button', { name: 'Again' })).toBeVisible()
  await expect.poll(() => namesOf(reopened.getByRole('button', pieces))).toEqual(second)
})

test('an item opened from Today leads back to the same outfit after editing', async () => {
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()
  await app.getByRole('button', { name: 'Brown belt' }).click()
  await app.getByRole('link', { name: 'Open in the wardrobe' }).click()
  await app.getByRole('link', { name: 'Edit' }).click()
  await app.getByRole('textbox', { name: 'Name' }).fill('My brown belt')
  await app.getByRole('button', { name: 'Save' }).click()
  await app.getByRole('main').getByRole('link', { name: 'Today' }).click()

  await expect.element(app.getByRole('button', { name: 'My brown belt' })).toBeVisible()
})

test('a locked item stays, and the others are replaced or left out', async () => {
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()

  await app.getByRole('button', { name: 'Brown belt' }).click()
  await app.getByRole('button', { name: 'Replace' }).click()
  await expect.element(app.getByText('Nothing else goes with the rest.')).toBeVisible()
  await app.getByRole('button', { name: 'Lock', exact: true }).click()
  await app.getByRole('button', { name: 'Close' }).click()
  await expect.element(app.getByRole('button', { name: 'Brown belt Locked' })).toBeVisible()

  await app.getByRole('button', { name: 'Leather watch' }).click()
  await app.getByRole('button', { name: 'Leave it out' }).click()
  await expect.element(app.getByRole('button', { name: 'Leather watch' })).not.toBeInTheDocument()

  await app.getByRole('button', { name: 'Adjust, 2 set by you' }).click()
  await app.getByRole('button', { name: 'Watch Your choice', pressed: false }).click()
  await app.getByRole('button', { name: /^Sunglasses No sun/ }).click()
  await expect
    .element(app.getByRole('button', { name: 'Watch For work', pressed: true }))
    .toBeVisible()
  await app.getByRole('button', { name: 'Unlock all' }).click()
  await app.getByRole('button', { name: 'Done' }).click()

  await expect.element(app.getByRole('button', { name: 'Leather watch' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Black sunglasses' })).toBeVisible()
  await expect
    .element(app.getByRole('button', { name: 'Brown belt Locked' }))
    .not.toBeInTheDocument()
})

test('another wardrobe says what is missing in it', async () => {
  const app = await openApp('/')

  await app.getByRole('button', { name: /City flat/ }).click()
  await app.getByRole('button', { name: 'Family home 5 items' }).click()

  await expect.element(app.getByText('No clean top or bottom for work.')).toBeVisible()
  await expect.element(app.getByRole('link', { name: 'Add clothes' })).toBeVisible()
})

test('a swipe over the figure and a drag on the slider change the occasion', async () => {
  const app = await openApp('/')
  const slider = app.getByRole('group', { name: 'Occasion' })
  const chosen = (name: string) =>
    expect
      .element(app.getByRole('button', { name, exact: true }))
      .toHaveAttribute('aria-pressed', 'true')
  await chosen('Work')

  await drag({ x: 300, y: 400 }, { x: 150, y: 410 })
  await chosen('Going out')

  const { left, right, top } = slider.element().getBoundingClientRect()
  await drag({ x: (left + right) / 2, y: top + 20 }, { x: right - 20, y: top + 20 })
  await chosen('Casual')

  await drag({ x: 300, y: 400 }, { x: 150, y: 410 })
  await chosen('Casual')
  await drag({ x: 150, y: 400 }, { x: 300, y: 410 })
  await chosen('Going out')
})

test.for([
  { width: 384, height: 712 },
  { width: 384, height: 832 },
])('the outfit and everything around it fit on $height px of height', async (size) => {
  onTestFinished(() => page.viewport(384, 832))
  await page.viewport(size.width, size.height)
  const app = await openApp('/')
  await expect.element(app.getByRole('button', { name: 'Casual' })).toBeVisible()
  expect(overflow()).toBeLessThanOrEqual(0)

  await app.getByRole('button', { name: 'Suit up' }).click()

  await expect.element(app.getByRole('button', { name: 'Wore it' })).toBeInViewport({ ratio: 1 })
  await expect.element(app.getByRole('link', { name: 'Settings' })).toBeInViewport({ ratio: 1 })
  expect(overflow()).toBeLessThanOrEqual(0)
})

test('every time has its own outfit, and Again changes only that one', async () => {
  const app = await openApp('/')
  const shown = () => namesOf(app.getByRole('button', pieces))
  const again = app.getByRole('button', { name: 'Again' })
  const wear = app.getByRole('button', { name: 'Wore it' })
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.element(wear).toBeVisible()
  const forToday = shown()

  await app.getByRole('button', { name: 'Today', exact: true }).click()
  const today = app.getByRole('region', { name: 'Today' })
  const tomorrow = app.getByRole('region', { name: 'Tomorrow' })
  await expect
    .element(today.getByRole('button', { name: /^Day ?Picked/ }))
    .toHaveAttribute('aria-pressed', 'true')
  await today.getByRole('button', { name: /^Night/ }).click()
  await expect.element(app.getByRole('button', { name: 'Tonight' })).toBeVisible()
  await expect
    .element(app.getByRole('button', { name: 'Going out' }))
    .toHaveAttribute('aria-pressed', 'true')
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.element(wear).toBeVisible()
  const forTonight = shown()
  await again.click()
  await expect.poll(shown).not.toEqual(forTonight)

  await app.getByRole('button', { name: 'Tonight' }).click()
  await tomorrow.getByRole('button', { name: /^Night/ }).click()
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.element(again).toBeVisible()
  await expect.element(wear).not.toBeInTheDocument()

  await app.getByRole('button', { name: 'Tomorrow night' }).click()
  await today.getByRole('button', { name: /^Day/ }).click()
  await expect.poll(shown).toEqual(forToday)
})

test('in the evening, the day is over and Today is about tomorrow', async () => {
  vi.setSystemTime(new Date(2026, 3, 10, 19, 30))
  const app = await openApp('/')
  await app.getByRole('button', { name: /^2°/ }).click()
  await expect.element(app.getByText(/^Tomorrow 8:00 to 18:00/)).toBeVisible()
  await userEvent.keyboard('{Escape}')

  await app.getByRole('button', { name: 'Tomorrow', exact: true }).click()
  const today = app.getByRole('region', { name: 'Today' })
  await expect.element(today.getByRole('button', { name: /^Day ?Over/ })).toBeDisabled()
  await today.getByRole('button', { name: /^Night/ }).click()

  await app.getByRole('button', { name: /^1°/ }).click()
  await expect.element(app.getByText(/^Tonight 19:00 to 24:00/)).toBeVisible()
})

test('what changes while Suit up waits for the forecast is not lost', async () => {
  const { promise: forecastAfter, resolve: letForecastCome } = Promise.withResolvers<void>()
  const app = await openApp('/', { forecastAfter })
  const goingOut = app.getByRole('button', { name: 'Going out', exact: true })

  await app.getByRole('button', { name: 'Suit up' }).click()
  await goingOut.click()
  letForecastCome()

  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()
  await expect.element(goingOut).toHaveAttribute('aria-pressed', 'true')
})

test('without a forecast it still suggests, and says for what', async () => {
  const app = await openApp('/', { weather: 'failed' })

  await app.getByRole('button', { name: 'Suit up' }).click()

  await expect.element(app.getByText('For a dry day at 15°', { exact: true })).toBeVisible()
})

const overflow = () => document.documentElement.scrollHeight - window.innerHeight

type Point = { x: number; y: number }

/** Playwright's mouse is not reachable from the browser, so these are the events that a finger sends. */
async function drag(from: Point, to: Point) {
  const send = (type: string, { x, y }: Point, buttons: number) =>
    document
      .elementFromPoint(x, y)
      ?.dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, buttons, isPrimary: true }),
      )
  send('pointerdown', from, 1)
  send('pointermove', to, 1)
  send('pointerup', to, 0)
}

function namesOf(buttons: { elements: () => Element[] }): string[] {
  return buttons.elements().map((button) => button.textContent)
}

test('favorites and excluded pairs survive reopening and can be removed in Settings', async () => {
  const app = await openApp('/')
  const press = (name: string | RegExp) => app.getByRole('button', { name }).click()
  await press('Suit up')
  await press(/^Adjust/)
  await press('Add to favorites')
  await expect.element(app.getByText('Outfit saved to favorites')).toBeVisible()
  await press(/^Adjust/)
  await expect.element(app.getByRole('button', { name: 'Remove favorite' })).toBeVisible()
  await press('Keep two items apart')
  const picker = app.getByRole('group', { name: /Choose two items/ })
  await picker.getByRole('button', { name: 'Brown belt' }).click()
  await picker.getByRole('button', { name: 'Leather watch' }).click()
  await picker.getByRole('button', { name: 'Keep apart' }).click()
  await expect.element(app.getByText('Kept apart')).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Leather watch' })).not.toBeInTheDocument()
  await app.unmount()
  const settings = await openApp('/settings')
  await expect.element(settings.getByText('Favorite outfits')).toBeVisible()
  await expect.element(settings.getByText(/Brown belt · Leather watch/)).toBeVisible()
  await settings.getByRole('button', { name: 'Allow pair' }).click()
  await expect.element(settings.getByText('Pair allowed again')).toBeVisible()
  await settings.getByRole('button', { name: 'Remove favorite' }).click()
  await expect.element(settings.getByText('Favorite removed')).toBeVisible()
  await settings.unmount()
  const reopened = await openApp('/')
  await expect.element(reopened.getByRole('button', { name: 'Leather watch' })).toBeVisible()
})
