import { useSyncExternalStore } from 'react'

const MINUTE = 60_000

/** The time to the minute. It is also right after the phone was asleep. */
export function useNow(): number {
  return useSyncExternalStore(subscribe, () => Math.floor(Date.now() / MINUTE) * MINUTE)
}

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, MINUTE / 4)
  document.addEventListener('visibilitychange', onChange)

  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onChange)
  }
}

/** The next midnight on the clock of this phone. */
export const midnightAfter = (time: number): number => new Date(time).setHours(24, 0, 0, 0)
