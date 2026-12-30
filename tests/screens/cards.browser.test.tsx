import { expect, test } from 'vitest'

import { connect } from '@/data/database.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { createMockPackage } from '@/data/mock/mock-package.ts'
import { storeMockHistory, storeMockItems } from '@/data/mock/mock-wardrobe.ts'

import { openApp } from './open-app.tsx'

const WHITE = 'rgb(255, 255, 255)'

test('every card starts and ends 16 px from the edge of the phone', async () => {
  const database = await connect()
  await storeMockItems(database, MOCK_ITEMS)
  await storeMockHistory(database, Date.now())
  const app = await openApp('/settings')
  await expect.poll(edgesOfCards).toEqual(['16 to 368'])

  await app.getByRole('link', { name: 'History' }).click()
  await expect.element(app.getByRole('button', { name: /^Work: / }).first()).toBeVisible()
  await expect.poll(edgesOfCards).toEqual(['16 to 368'])

  await app.getByRole('link', { name: 'Wardrobe' }).click()
  await app.getByRole('button', { name: 'City flat, choose another wardrobe' }).click()
  await expect.element(app.getByRole('button', { name: 'Family home 5 items' })).toBeVisible()
  await expect.poll(edgesOfCards).toEqual(['16 to 368'])
  await app.getByRole('button', { name: 'Close' }).click()

  await app.getByRole('link', { name: 'Add' }).click()
  await expect.poll(edgesOfCards).toEqual(['16 to 368'])
  await app
    .getByLabelText('Import a package')
    .upload(new File([await createMockPackage()], 'package.zip'))
  await expect.element(app.getByRole('heading', { name: 'To add' })).toBeVisible()
  await expect.poll(edgesOfCards).toEqual(['16 to 368'])
})

test('the first steps on Today are such cards too', async () => {
  const app = await openApp('/')
  await expect.element(app.getByRole('link', { name: /^Add clothes/ })).toBeVisible()
  await expect.poll(edgesOfCards).toEqual(['16 to 368'])
})

/** Every pair of edges that the cards on the screen have. A card is white, wide, and not as round as a button. */
function edgesOfCards(): string[] {
  const cards = [...document.querySelectorAll('main *, [role=dialog] *')].filter((element) => {
    const { backgroundColor, borderTopLeftRadius } = getComputedStyle(element)
    const { width, height } = element.getBoundingClientRect()

    return (
      backgroundColor === WHITE &&
      width > 300 &&
      Number.parseFloat(borderTopLeftRadius) < height / 2
    )
  })

  return [
    ...new Set(
      cards.map((card) => {
        const { left, right } = card.getBoundingClientRect()

        return `${left} to ${right}`
      }),
    ),
  ]
}
