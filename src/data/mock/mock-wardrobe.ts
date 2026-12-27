import { deleteDB } from 'idb'

import { itemSchema } from '@/domain/item.ts'

import { MOCK_DATABASE_NAME, openDatabase, type KlozetDatabase } from '../database.ts'
import { storeItem } from '../wardrobe.ts'
import { MOCK_ITEMS, type MockItem } from './mock-items.ts'

/** Open any screen with `?mock=<name>` to start from that wardrobe. */
const MOCK_WARDROBES: ReadonlyMap<string, readonly MockItem[]> = new Map([
  ['full', MOCK_ITEMS],
  ['empty', []],
  ['many', Array.from({ length: 6 }, () => MOCK_ITEMS).flat()],
])

/** Remembers for one browser tab which wardrobe it started from. */
const STARTED_FROM = 'klozet-mock-wardrobe'

const DRAWINGS = import.meta.glob<string>('/src/assets/drawings/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
})

/**
 * A new tab gets a fresh wardrobe. A reload keeps what you changed in the tab, so you can check
 * that a change was saved. The real wardrobe is never opened here.
 */
export async function startMockWardrobe(): Promise<void> {
  const startedFrom = sessionStorage.getItem(STARTED_FROM)
  const requested = new URLSearchParams(window.location.search).get('mock')
  const name = requested ?? startedFrom ?? 'full'
  if (name === startedFrom) return

  const items = MOCK_WARDROBES.get(name)
  if (!items) {
    const names = [...MOCK_WARDROBES.keys()].join(', ')
    throw new Error(`There is no mock wardrobe named ${name}. Use one of: ${names}.`)
  }

  localStorage.clear()
  await deleteDB(MOCK_DATABASE_NAME)
  const database = await openDatabase(MOCK_DATABASE_NAME)
  await storeMockItems(database, items)
  database.close()

  sessionStorage.setItem(STARTED_FROM, name)
}

export async function storeMockItems(
  database: KlozetDatabase,
  items: readonly MockItem[],
): Promise<void> {
  await Promise.all(
    items.map(async ({ drawing, ...properties }, index) => {
      const svg = DRAWINGS[`/src/assets/drawings/${drawing}.svg`]
      if (!svg) throw new Error(`There is no drawing named ${drawing}.`)

      const item = itemSchema.parse({
        ...properties,
        id: mockId('a', index),
        drawingId: mockId('b', index),
      })

      const picture = new Blob([svg], { type: 'image/svg+xml' })
      await storeItem(database, item, new Map([[item.drawingId, picture]]))
    }),
  )
}

/** The same item keeps its id in every tab, so a link to it keeps working. */
function mockId(kind: 'a' | 'b', index: number): string {
  return `00000000-0000-4000-${kind}000-${String(index).padStart(12, '0')}`
}
