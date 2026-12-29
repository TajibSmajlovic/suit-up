const EASE_SHEET = 'cubic-bezier(0.32, 0.72, 0, 1)'
const EASE_RELEASE = 'cubic-bezier(0.34, 1.56, 0.64, 1)'

/** The part of `tie-*` in index.html in which something moves. After it, the bow tie only waits. */
const TYING = 0.45

/**
 * Takes away the opening picture of index.html once the first screen is there. The key falls into the navigation, and
 * its landing opens the app. The screen takes taps from the start.
 */
export async function endOpening(): Promise<void> {
  const opening = document.getElementById('opening')
  const key = opening?.querySelector('span')
  if (!opening || !key) return

  await finishTying(key)
  const button = document.querySelector('[data-bow-tie]')
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!button || isCalm) {
    opening.remove()
    document.getElementById('root')?.animate([{ opacity: 0 }, {}], 150)
    return
  }

  opening.classList.add('is-landing')
  await fall(key, button)
  opening.remove()
  land(button)
}

/** It ties itself again and again while the app takes long to load, so this round becomes the last one. */
async function finishTying(key: Element): Promise<void> {
  const lastRounds = key.getAnimations({ subtree: true }).flatMap(({ effect, finished }) => {
    const round = effect?.getComputedTiming().currentIteration
    // It has not begun when the app was there soon enough.
    if (typeof round !== 'number') return []
    effect?.updateTiming({ iterations: round + TYING })

    return [finished]
  })

  await Promise.all(lastRounds)
}

/** The navigation is there first, so that the key has something to fall into. */
async function fall(key: Element, button: Element): Promise<void> {
  const from = key.getBoundingClientRect()
  const to = button.getBoundingClientRect()
  const x = to.x + to.width / 2 - (from.x + from.width / 2)
  const y = to.y + to.height / 2 - (from.y + from.height / 2)

  document
    .querySelector('nav')
    ?.animate([{ translate: '0 100%' }, {}], { duration: 240, easing: EASE_SHEET })
  await key.animate(
    [{}, { translate: `${x}px ${y}px`, scale: to.width / from.width, boxShadow: 'none' }],
    { delay: 40, duration: 270, easing: 'cubic-bezier(0.5, 0.05, 0.8, 0.6)' },
  ).finished
}

function press(part: Element | null, pressed: Keyframe) {
  part?.animate([{}, { ...pressed, offset: 0.25, easing: EASE_RELEASE }, {}], {
    duration: 310,
    easing: 'ease-out',
  })
}

/** The key goes down under its own weight, as under a finger, and the screen comes: what is in its corners last. */
function land(button: Element): void {
  press(button.firstElementChild, { translate: '0 -1px' })
  for (const wing of button.querySelectorAll('[data-wing]')) press(wing, { scale: '1.2 0.55' })
  press(button.querySelector('[data-knot]'), { scale: 0.65 })
  document
    .querySelector('nav')
    ?.animate([{}, { translate: '0 4px', offset: 0.25 }, {}], { duration: 240, easing: 'ease-out' })

  document
    .querySelector('main')
    ?.animate([{ opacity: 0, translate: '0 14px' }, {}], { duration: 240, easing: EASE_SHEET })
  for (const corner of document.querySelectorAll('.opens-last')) {
    corner.animate([{ opacity: 0 }, {}], {
      delay: 90,
      duration: 200,
      easing: 'ease-out',
      fill: 'backwards',
    })
  }
}
