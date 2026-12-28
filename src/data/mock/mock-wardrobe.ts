import { deleteDB } from 'idb'

import { itemSchema } from '@/domain/item.ts'
import { wardrobeSchema } from '@/domain/wardrobe.ts'

import { MOCK_DATABASE_NAME, openDatabase, type AppDatabase } from '../database.ts'
import { storeItems } from '../items.ts'
import { MOCK_ITEMS, MOCK_WARDROBES, type MockItem } from './mock-items.ts'

/** Open any screen with `?mock=<name>` to start from that wardrobe. */
const MOCK_STARTS: ReadonlyMap<string, readonly MockItem[]> = new Map([
  ['full', MOCK_ITEMS],
  ['empty', []],
  ['many', [1, 2, 3, 4].flatMap((copy) => MOCK_ITEMS.map((item) => copyOf(item, copy)))],
])

/** Remembers for one browser tab which wardrobe it started from. */
const STARTED_FROM = 'suitup-mock-wardrobe'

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

  const items = MOCK_STARTS.get(name)
  if (!items) {
    const names = [...MOCK_STARTS.keys()].join(', ')
    throw new Error(`There is no mock wardrobe named ${name}. Use one of: ${names}.`)
  }

  await deleteDB(MOCK_DATABASE_NAME)
  const database = await openDatabase(MOCK_DATABASE_NAME)
  await storeMockItems(database, items)
  database.close()

  sessionStorage.setItem(STARTED_FROM, name)
}

/** Fills a phone with these clothes. Without any, it stays as a new phone is. */
export async function storeMockItems(
  database: AppDatabase,
  items: readonly MockItem[],
): Promise<void> {
  localStorage.clear()
  if (items.length === 0) return

  const wardrobes = MOCK_WARDROBES.map((wardrobe, index) =>
    wardrobeSchema.parse({ id: mockId('8', index), ...wardrobe }),
  )
  await database.clear('wardrobes')
  await Promise.all(wardrobes.map((wardrobe) => database.put('wardrobes', wardrobe)))

  await Promise.all(
    items.map(async ({ drawing, wardrobe = 'City flat', ...properties }, index) => {
      const item = itemSchema.parse({
        ...properties,
        id: mockId('a', index),
        wardrobeId: wardrobes.find(({ name }) => name === wardrobe)?.id,
        drawingId: mockId('b', index),
      })

      await storeItems(database, [item], new Map([[item.drawingId, mockDrawing(drawing)]]))
    }),
  )
}

export function mockDrawing(name: string): Blob {
  const svg = DRAWINGS[`/src/assets/drawings/${name}.svg`]
  if (!svg) throw new Error(`There is no drawing named ${name}.`)

  return new Blob([svg], { type: 'image/svg+xml' })
}

/** The same item or wardrobe keeps its id in every tab, so a link to it keeps working. */
export function mockId(kind: '8' | '9' | 'a' | 'b', index: number): string {
  return `00000000-0000-4000-${kind}000-${String(index).padStart(12, '0')}`
}

/** All of them in the first wardrobe, with a name that tells them apart. */
function copyOf(item: MockItem, copy: number): MockItem {
  return { ...item, name: copy === 1 ? item.name : `${item.name} ${copy}`, wardrobe: 'City flat' }
}
