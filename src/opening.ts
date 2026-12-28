/**
 * Takes away the opening picture of index.html once the first screen is there. The screen shows and
 * takes taps at once, while the bow tie finishes and lands on the Suit up button.
 */
export async function endOpening(): Promise<void> {
  const opening = document.getElementById('opening')
  const bowTie = opening?.querySelector('svg')
  if (!opening || !bowTie) return

  opening.classList.add('is-leaving')
  await Promise.all(bowTie.getAnimations({ subtree: true }).map(({ finished }) => finished))
  await land(bowTie)

  opening.remove()
}

function land(bowTie: SVGSVGElement): Promise<unknown> {
  const button = document.querySelector('[data-bow-tie]')
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!button || isCalm) return bowTie.animate({ opacity: 0 }, 150).finished

  const from = bowTie.getBoundingClientRect()
  const to = button.getBoundingClientRect()
  const x = to.x + to.width / 2 - (from.x + from.width / 2)
  const y = to.y + to.height / 2 - (from.y + from.height / 2)

  return bowTie.animate(
    [
      {},
      { opacity: 1, offset: 0.7 },
      { opacity: 0, translate: `${x}px ${y}px`, scale: to.width / from.width },
    ],
    { duration: 320, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' },
  ).finished
}
