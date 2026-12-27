import './app.css'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { expect, test } from 'vitest'
import { render } from 'vitest-browser-react'

import { connect } from './data/database.ts'
import { MOCK_ITEMS } from './data/mock/mock-items.ts'
import { storeMockItems } from './data/mock/mock-wardrobe.ts'
import { createAppRouter } from './router.tsx'

test('an empty wardrobe leads to adding clothes', async () => {
  const app = await openApp('/wardrobe')

  await app.getByRole('link', { name: 'Add clothes' }).click()

  await expect.element(app.getByRole('heading', { level: 1 })).toHaveTextContent('Add clothes')
})

test('the wardrobe lists stored items by section, with their drawing and status', async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)

  const app = await openApp('/wardrobe')
  const tops = app.getByRole('region', { name: 'Tops' })
  const halfZip = tops.getByRole('listitem').filter({ hasText: 'Green half-zip' })
  const sweater = tops.getByRole('listitem').filter({ hasText: 'Navy merino sweater' })

  await expect.element(halfZip).toBeVisible()
  await expect.element(sweater.getByText('In the laundry')).toBeVisible()

  const drawing = halfZip.getByRole('presentation')
  await expect.poll(() => widthOf(drawing.element())).toBeGreaterThan(100)
})

async function openApp(path: string) {
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }))

  return render(<RouterProvider router={router} />)
}

function widthOf(image: Element): number {
  return image instanceof HTMLImageElement ? image.naturalWidth : 0
}
