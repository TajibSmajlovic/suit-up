import { afterEach, beforeEach, vi } from 'vitest'

/** Friday, 10 April 2026. */
export const MORNING = new Date(2026, 3, 10, 7, 30)

/** Every test in the file starts on that morning. Only the date stands still, because the app waits with timers. */
export function startInTheMorning(): void {
  beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: MORNING }))
  afterEach(() => vi.useRealTimers())
}

/** Too long for any column, with one word that has to break. */
export const LONG_NAME = 'Extraordinarilylongword coat with geometric stripes and a hood'
