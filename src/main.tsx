import './app.css'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { createAppRouter } from './router.tsx'

if (import.meta.env.DEV) {
  const { loadSampleOnRequest } = await import('./data/sample/sample-wardrobe.ts')
  await loadSampleOnRequest()
}

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root element.')

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={createAppRouter()} />
  </StrictMode>,
)
