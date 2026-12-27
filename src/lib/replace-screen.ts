import type { NavigationType } from './navigation-type.ts'

/**
 * Animates one screen replacing another, with the styles in src/motion.css. The arriving screen is the
 * real page from the start, so it can be tapped and scrolled while it still moves.
 *
 * @param replace puts the new screen in the page, and resolves when it is there.
 */
export function replaceScreen(type: NavigationType, replace: () => Promise<void>): Promise<void> {
  mark('leaving', type)

  const transition = document.startViewTransition(async () => {
    await replace()
    mark('arriving', type)
  })
  // The next navigation can cut this animation short. The screen itself has changed by then.
  transition.ready.catch(() => {})

  return transition.updateCallbackDone
}

function mark(role: 'leaving' | 'arriving', type: NavigationType) {
  const screen = document.querySelector<HTMLElement>('.screen')
  if (!screen) return

  delete screen.dataset['leaving']
  delete screen.dataset['arriving']
  screen.dataset[role] = type
}
