import { navigationType, type NavigationType } from './navigation-type.ts'

type Navigation = Readonly<{ from: string; to: string }>

/**
 * Animates one screen replacing another, with the styles in src/motion.css. The arriving screen is the
 * real page from the start, so it can be tapped and scrolled while it still moves.
 *
 * @param replace puts the new screen in the page, and resolves when it is there.
 */
export function replaceScreen(navigation: Navigation, replace: () => Promise<void>): Promise<void> {
  if (!document.startViewTransition) return replace()

  const type = navigationType(navigation.from, navigation.to)

  markScreen('leaving', type)
  const drawing = findDrawing(type, navigation)
  const heightBefore = drawing?.height ?? 0
  drawing?.setAttribute('data-growing', '')

  const transition = document.startViewTransition(async () => {
    await replace()

    markScreen('arriving', type)
    await growDrawing(findDrawing(type, navigation), heightBefore)
  })
  // The next navigation can cut this animation short. The screen itself has changed by then.
  transition.ready.catch(() => {})

  return transition.updateCallbackDone
}

function markScreen(role: 'leaving' | 'arriving', type: NavigationType) {
  const screen = document.querySelector<HTMLElement>('.screen')
  if (!screen) return

  delete screen.dataset['leaving']
  delete screen.dataset['arriving']
  screen.dataset[role] = type

  for (const drawing of screen.querySelectorAll('[data-growing]')) {
    drawing.removeAttribute('data-growing')
  }
}

/** The drawing of the item that a screen opens or closes. `data-grows` holds the id of its item. */
function findDrawing(type: NavigationType, { from, to }: Navigation): HTMLImageElement | undefined {
  if (type === 'switch') return undefined

  const drawings = document.querySelectorAll<HTMLImageElement>('.screen img[data-grows]')
  const ids = `${from}/${to}`.split('/')

  return [...drawings].find(({ dataset }) => ids.includes(dataset['grows'] ?? ''))
}

async function growDrawing(drawing: HTMLImageElement | undefined, heightBefore: number) {
  if (!drawing) return

  // It has no size before it is loaded. A broken picture simply does not grow.
  await drawing.decode().catch(() => {})
  drawing.dataset['growing'] = drawing.height > heightBefore ? 'larger' : 'smaller'
}
