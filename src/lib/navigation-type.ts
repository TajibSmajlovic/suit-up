const TABS = ['/wardrobe', '/add', '/history'] as const
export type TabPath = (typeof TABS)[number] | '/'

/** Screens outside the other tabs, including Settings, belong to Today. */
export function tabFor(path: string): TabPath {
  return TABS.find((tab) => path === tab || path.startsWith(`${tab}/`)) ?? '/'
}

/** How one screen replaces another. src/motion.css has an animation for each type. */
export type NavigationType = 'open' | 'close' | 'switch'

export function navigationType(from: string, to: string): NavigationType {
  if (liesOn(to, from)) return 'open'
  if (liesOn(from, to)) return 'close'

  return 'switch'
}

function liesOn(screen: string, base: string): boolean {
  return screen !== base && (tabFor(screen) === base || screen.startsWith(`${base}/`))
}
