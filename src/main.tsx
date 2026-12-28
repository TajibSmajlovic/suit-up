import './app.css'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { IS_MOCK } from './data/database.ts'
import { endOpening } from './opening.ts'
import { createAppRouter } from './router.tsx'

if (IS_MOCK) {
  const { startMockWardrobe } = await import('./data/mock/mock-wardrobe.ts')
  const { startMockWeather } = await import('./data/mock/mock-weather.ts')
  await startMockWardrobe()
  await startMockWeather()
}

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root element.')

// A long press on a link would open the menu of the browser.
document.addEventListener('contextmenu', (event) => {
  const isOnLink = event.target instanceof Element && event.target.closest('a')
  if (event.pointerType === 'touch' && isOnLink) event.preventDefault()
})

const router = createAppRouter()
const stopWaiting = router.subscribe('onRendered', () => {
  stopWaiting()
  void endOpening()
})

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
