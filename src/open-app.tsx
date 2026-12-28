import './app.css'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render } from 'vitest-browser-react'

import { mockWeather } from './data/mock/mock-weather.ts'
import { createAppRouter } from './router.tsx'

type Weather = Parameters<typeof mockWeather>[0]

/** Shows the whole app in a test, opened at an address. Its weather is always made up. */
export async function openApp(path: string, { weather = 'rain' }: { weather?: Weather } = {}) {
  await mockWeather(weather)
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }))

  return render(<RouterProvider router={router} />)
}
