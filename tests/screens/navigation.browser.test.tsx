import { expect, test } from 'vitest'

import { connect } from '@/data/database.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { storeMockItems } from '@/data/mock/mock-wardrobe.ts'

import { openApp } from './open-app.tsx'

test.for([
  { from: '/', name: 'Settings', tab: 'Today' },
  { from: '/wardrobe', name: 'Filters', tab: 'Wardrobe' },
])(
  'Back takes the place of the $name icon and keeps the tab selected',
  async ({ from, name, tab }) => {
    await storeMockItems(await connect(), MOCK_ITEMS)
    const app = await openApp(from)
    const open = app.getByRole('link', { name })
    await expect.element(open).toBeVisible()
    const target = open.element().getBoundingClientRect().toJSON()

    await open.click()
    const back = app.getByRole('link', { name: 'Back' })
    await expect.element(back).toBeVisible()
    const navigation = app.getByRole('navigation', { name: 'Main' })
    await expect
      .element(navigation.getByRole('link', { name: tab }))
      .toHaveAttribute('aria-current', 'page')
    window.scrollTo(0, document.body.scrollHeight)
    await expect.poll(() => back.element().getBoundingClientRect().toJSON()).toEqual(target)

    await back.click()
    await expect.element(open).toBeVisible()
  },
)

test('Back stays in reach at the end of a long form', async () => {
  const app = await openApp('/add/item')
  const back = app.getByRole('main').getByRole('link', { name: 'Add' })
  await expect.element(back).toBeVisible()
  window.scrollTo(0, document.body.scrollHeight)

  await expect.poll(() => window.scrollY).toBeGreaterThan(0)
  await expect.element(back).toBeInViewport({ ratio: 1 })
  await back.click()
  await expect.element(app.getByRole('link', { name: 'Enter it yourself' })).toBeVisible()
})
