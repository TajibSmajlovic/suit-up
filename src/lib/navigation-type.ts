export type TabPath = '/' | '/wardrobe' | '/add' | '/history'

/** The screens of the bottom navigation. Every other screen opens on top of one of them. */
const TABS: readonly TabPath[] = ['/wardrobe', '/add', '/history', '/']

/** How one screen replaces another. src/motion.css has an animation for each type. */
export type NavigationType = 'open' | 'close' | 'switch'

export function navigationType(from: string, to: string): NavigationType {
  if (liesOn(to, from)) return 'open'
  if (liesOn(from, to)) return 'close'

  return 'switch'
}

/** `/wardrobe/42` lies on `/wardrobe`. A screen outside the other tabs, as `/settings`, lies on Today. */
function liesOn(screen: string, base: string): boolean {
  if (screen === base) return false
  if (screen.startsWith(`${base}/`)) return true

  return base === '/' && !TABS.some((tab) => isWithin(screen, tab))
}

function isWithin(screen: string, tab: TabPath): boolean {
  return screen === tab || screen.startsWith(`${tab}/`)
}
