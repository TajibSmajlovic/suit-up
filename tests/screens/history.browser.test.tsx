import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { connect } from '@/data/database.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { storeMockHistory, storeMockItems } from '@/data/mock/mock-wardrobe.ts'

import { openApp } from './open-app.tsx'

const now = new Date(2026, 3, 10, 7, 30)

beforeEach(async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  vi.useFakeTimers({ toFake: ['Date'], now })
})

afterEach(() => vi.useRealTimers())

test('an outfit that was worn is in the history, until that is undone', async () => {
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()
  await app.getByRole('button', { name: 'Wore it' }).click()
  await expect.element(app.getByRole('button', { name: 'Worn today. Undo' })).toBeVisible()

  await app.getByRole('button', { name: 'Brown shoes' }).click()
  await expect.element(app.getByText('Last worn today', { exact: true })).toBeVisible()
  await app.getByRole('button', { name: 'Close' }).click()

  await app.getByRole('link', { name: 'History' }).click()
  await expect.element(app.getByRole('heading', { name: 'today' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: /^Work: .*Brown belt/ })).toBeVisible()

  await app.getByRole('link', { name: 'Today' }).click()
  await app.getByRole('button', { name: 'Worn today. Undo' }).click()
  await expect.element(app.getByRole('button', { name: 'Wore it' })).toBeVisible()

  await app.getByRole('link', { name: 'History' }).click()
  await expect.element(app.getByRole('heading', { name: 'No outfits yet' })).toBeVisible()
})

test('a worn outfit leads to its items, and can be removed and brought back', async () => {
  await storeMockHistory(await connect(), now.getTime())
  const app = await openApp('/history')
  const yesterday = app.getByRole('region', { name: 'yesterday' })

  await expect
    .element(app.getByRole('button', { name: /^Going out at night: / }).first())
    .toBeVisible()
  await expect.element(app.getByRole('button', { name: /^Casual: / }).first()).toBeVisible()
  await yesterday.getByRole('button', { name: /^Work: Black coat/ }).click()
  await app.getByRole('button', { name: 'Remove from history' }).click()
  await expect.element(yesterday).not.toBeInTheDocument()

  await app.getByRole('button', { name: 'Undo' }).click()
  await yesterday.getByRole('button', { name: /^Work: Black coat/ }).click()
  await app.getByRole('link', { name: 'Burgundy sweater' }).click()

  await expect.element(app.getByRole('heading', { name: 'Burgundy sweater' })).toBeVisible()
  await expect.element(app.getByText('Last worn yesterday, on 9 of the last 30 days')).toBeVisible()
  await expect.element(app.getByText('16 days', { exact: true })).toBeVisible()

  await app.getByRole('main').getByRole('link', { name: 'History' }).click()
  await expect.element(yesterday.getByRole('button', { name: /^Work: Black coat/ })).toBeVisible()
})

test('work and an evening out on one day are both in the history', async () => {
  const app = await openApp('/')
  const wear = app.getByRole('button', { name: 'Wore it' })
  await app.getByRole('button', { name: 'Suit up' }).click()
  await wear.click()
  await app.getByRole('button', { name: 'Today', exact: true }).click()
  await app
    .getByRole('region', { name: 'Today' })
    .getByRole('button', { name: /^Night/ })
    .click()
  await app.getByRole('button', { name: 'Suit up' }).click()
  await wear.click()
  await expect.element(app.getByRole('button', { name: 'Worn today. Undo' })).toBeVisible()

  await app.getByRole('link', { name: 'History' }).click()
  const today = app.getByRole('region', { name: 'today' })
  await expect.element(today.getByRole('button', { name: /^Work: / })).toBeVisible()
  await today.getByRole('button', { name: /^Going out at night: / }).click()
  await expect.element(app.getByText('Worn today at night')).toBeVisible()
})

/** Plans an outfit for the day and one for the night, without wearing either, and opens the history a day later. */
async function forgetBoth() {
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()
  await app.getByRole('button', { name: 'Today', exact: true }).click()
  await app
    .getByRole('region', { name: 'Today' })
    .getByRole('button', { name: /^Night/ })
    .click()
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.element(app.getByRole('button', { name: 'Wore it' })).toBeVisible()
  await app.unmount()
  vi.setSystemTime(new Date(2026, 3, 11, 9))

  return openApp('/history')
}

test('the next day, the history asks about each outfit that was not confirmed', async () => {
  const app = await forgetBoth()
  const forDay = app.getByRole('region', { name: 'Did you wear this yesterday?' })
  const forNight = app.getByRole('region', { name: 'Did you wear this last night?' })
  const yesterday = app.getByRole('region', { name: 'yesterday', exact: true })

  await forNight.getByRole('button', { name: 'Wore it' }).click()
  await expect.element(forNight).not.toBeInTheDocument()
  await forDay.getByRole('button', { name: 'No' }).click()
  await expect.element(forDay).not.toBeInTheDocument()
  await expect.element(yesterday.getByRole('button', { name: /^Work/ })).not.toBeInTheDocument()

  await yesterday.getByRole('button', { name: /^Going out at night: / }).click()
  await app.getByRole('button', { name: 'Remove from history' }).click()
  await expect.element(app.getByRole('heading', { name: 'No outfits yet' })).toBeVisible()
  await app.unmount()

  const reopened = await openApp('/history')
  await expect.element(reopened.getByRole('heading', { name: 'No outfits yet' })).toBeVisible()
  await expect.element(forDay).not.toBeInTheDocument()
})

test('two days later, the history does not ask any more', async () => {
  await (await forgetBoth()).unmount()
  vi.setSystemTime(new Date(2026, 3, 12, 9))
  const app = await openApp('/history')

  await expect.element(app.getByRole('heading', { name: 'No outfits yet' })).toBeVisible()
})

test('the wardrobe can show least or most worn footwear first and keeps the sort on Back', async () => {
  await storeMockHistory(await connect(), now.getTime())
  const app = await openApp('/wardrobe')
  const shoes = app.getByRole('region', { name: 'Footwear' }).getByRole('link')
  await app.getByRole('link', { name: 'Filters' }).click()
  await app.getByRole('button', { name: 'Most worn first' }).click()
  await app.getByRole('link', { name: /^Show .* items/ }).click()
  await expect.element(shoes.first().getByText('Brown shoes')).toBeVisible()
  await shoes.first().click()
  await expect.element(app.getByText(/on 17 of the last 30 days$/)).toBeVisible()
  await app.getByRole('link', { name: 'Wardrobe' }).first().click()
  await expect.element(shoes.first().getByText('Brown shoes')).toBeVisible()
  await app.getByRole('link', { name: 'Filters' }).click()
  await app.getByRole('button', { name: 'Least worn first' }).click()
  await app.getByRole('link', { name: /^Show .* items/ }).click()
  await expect.element(shoes.last().getByText('Brown shoes')).toBeVisible()
})

test('the outfit for tomorrow cannot be worn yet', async () => {
  vi.setSystemTime(new Date(2026, 3, 10, 19, 30))
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()

  await expect.element(app.getByRole('button', { name: 'Adjust' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Wore it' })).not.toBeInTheDocument()

  vi.setSystemTime(new Date(2026, 3, 11, 7, 30))
  await app.unmount()
  const morning = await openApp('/')
  await expect.element(morning.getByRole('button', { name: 'Wore it' })).toBeVisible()
})
