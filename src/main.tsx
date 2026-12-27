import './app.css'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { IS_MOCK } from './data/database.ts'
import { createAppRouter } from './router.tsx'

if (IS_MOCK) {
  const { startMockWardrobe } = await import('./data/mock/mock-wardrobe.ts')
  await startMockWardrobe()
}

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root element.')

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={createAppRouter()} />
  </StrictMode>,
)
