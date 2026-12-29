import '@/app.css'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { vi } from 'vitest'
import { render } from 'vitest-browser-react'

import { mockWeather } from '@/data/mock/mock-weather.ts'
import { createAppRouter } from '@/router.tsx'

/**
 * Suit up draws one of several good outfits. Here every draw is almost zero, so the same clothes come
 * out in every run. No two draws are equal, because the router makes its keys from them.
 */
let draws = 0
vi.spyOn(Math, 'random').mockImplementation(() => {
  draws += 1

  return draws * 1e-9
})

type Options = {
  weather?: Parameters<typeof mockWeather>[0]
  forecastAfter?: Parameters<typeof mockWeather>[1]
}

/** Shows the whole app in a test, opened at an address. Its weather is always made up. */
export async function openApp(path: string, { weather = 'rain', forecastAfter }: Options = {}) {
  await mockWeather(weather, forecastAfter)
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }))

  return render(<RouterProvider router={router} />)
}
