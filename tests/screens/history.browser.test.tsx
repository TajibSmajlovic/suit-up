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
  await app.getByRole('button', { name: 'I wore this' }).click()
  await expect.element(app.getByRole('button', { name: 'Worn today. Undo' })).toBeVisible()

  await app.getByRole('button', { name: 'Brown shoes' }).click()
  await expect.element(app.getByText('Last worn: today')).toBeVisible()
  await app.getByRole('button', { name: 'Close' }).click()

  await app.getByRole('link', { name: 'History' }).click()
  await expect.element(app.getByRole('heading', { name: 'today' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: /^Work: .*Brown belt/ })).toBeVisible()

  await app.getByRole('link', { name: 'Today' }).click()
  await app.getByRole('button', { name: 'Worn today. Undo' }).click()
  await expect.element(app.getByRole('button', { name: 'I wore this' })).toBeVisible()

  await app.getByRole('link', { name: 'History' }).click()
  await expect.element(app.getByRole('heading', { name: 'No outfits yet' })).toBeVisible()
})

test('a worn outfit leads to its items, and can be removed and brought back', async () => {
  await storeMockHistory(await connect(), now.getTime())
  const app = await openApp('/history')
  const yesterday = app.getByRole('region', { name: 'yesterday' })

  await yesterday.getByRole('button', { name: /^Work: Black coat/ }).click()
  await app.getByRole('button', { name: 'Remove from the history' }).click()
  await expect.element(yesterday).not.toBeInTheDocument()

  await app.getByRole('button', { name: 'Undo' }).click()
  await yesterday.getByRole('button', { name: /^Work: Black coat/ }).click()
  await app.getByRole('link', { name: 'Burgundy sweater' }).click()

  await expect.element(app.getByRole('heading', { name: 'Burgundy sweater' })).toBeVisible()
  await expect.element(app.getByText('Last worn: yesterday')).toBeVisible()
})

test('the outfit for tomorrow cannot be worn yet', async () => {
  vi.setSystemTime(new Date(2026, 3, 10, 19, 30))
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()

  await expect.element(app.getByText(/^Tomorrow, tap “I wore this”/)).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'I wore this' })).not.toBeInTheDocument()

  vi.setSystemTime(new Date(2026, 3, 11, 7, 30))
  await app.unmount()
  const morning = await openApp('/')
  await expect.element(morning.getByRole('button', { name: 'I wore this' })).toBeVisible()
})
