import './app.css'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render } from 'vitest-browser-react'

import { createAppRouter } from './router.tsx'

/** Shows the whole app in a test, opened at an address. */
export async function openApp(path: string) {
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }))

  return render(<RouterProvider router={router} />)
}
