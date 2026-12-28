/** The curve and the time of the last step, in which the key, the navigation and the screen move as one. */
const ARRIVAL = { duration: 420, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }

/** The part of `tie-*` in index.html in which something moves. After it, the bow tie only waits. */
const TYING = 0.45

/**
 * Takes away the opening picture of index.html once the first screen is there. The bow tie finishes its knot, and
 * then lands as the Suit up key while the screen comes in under it. The screen takes taps from the start.
 */
export async function endOpening(): Promise<void> {
  const opening = document.getElementById('opening')
  const key = opening?.querySelector('span')
  if (!opening || !key) return

  await finishTying(key)
  opening.classList.add('is-leaving')
  const button = document.querySelector('[data-bow-tie]')
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!button || isCalm) {
    await key.animate({ opacity: 0 }, 150).finished
    opening.remove()
    return
  }

  await land(key, button)
  opening.remove()
  // It goes down under its own weight, as it does under a finger.
  button.firstElementChild?.animate([{}, { translate: '0 -1px', offset: 0.3 }, {}], 260)
}

/** It ties itself again and again while the app loads, so this round becomes the last one. */
async function finishTying(key: Element): Promise<void> {
  const animations = key.getAnimations({ subtree: true })
  for (const { effect } of animations) {
    const round = effect?.getComputedTiming().currentIteration ?? 0
    effect?.updateTiming({ iterations: round + TYING })
  }

  await Promise.all(animations.map(({ finished }) => finished))
}

async function land(key: Element, button: Element): Promise<void> {
  const from = key.getBoundingClientRect()
  const to = button.getBoundingClientRect()
  const x = to.x + to.width / 2 - (from.x + from.width / 2)
  const y = to.y + to.height / 2 - (from.y + from.height / 2)

  document.querySelector('nav')?.animate([{ translate: '0 100%' }, {}], ARRIVAL)
  document.querySelector('main')?.animate([{ translate: '0 24px' }, {}], ARRIVAL)
  await key.animate([{}, { translate: `${x}px ${y}px`, scale: to.width / from.width }], ARRIVAL)
    .finished
}
