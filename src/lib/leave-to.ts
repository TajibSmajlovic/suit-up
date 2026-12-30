import type { LinkProps, RegisteredRouter } from '@tanstack/react-router'

export type ScreenAddress = Pick<LinkProps, 'to' | 'params' | 'search'>

/**
 * Leaves a screen for one that it lies on. When that one is already in the history, this goes back to it:
 * its filters and scroll position are as they were, and Back does not open the left screen again.
 */
export function leaveTo(
  router: RegisteredRouter,
  screen: ScreenAddress,
  options?: { ignoreBlocker: boolean },
): void {
  const steps = stepsBackTo(router.buildLocation(screen).pathname)

  if (steps === undefined) {
    void router.navigate({ ...screen, ...options, replace: true })
  } else {
    router.history.go(-steps, options)
  }
}

function stepsBackTo(pathname: string): number | undefined {
  if (!window.navigation) return undefined
  const here = navigation.currentEntry?.index ?? 0
  const step = navigation
    .entries()
    .slice(0, here)
    .findLastIndex(({ url }) => url !== null && new URL(url).pathname === pathname)

  return step === -1 ? undefined : here - step
}
