import { deleteDB } from 'idb'

import { isAccessorySlot, type ItemType } from '@/domain/item-types.ts'
import { figurePlaceSchema, itemSchema, type FigurePlace, type Item } from '@/domain/item.ts'
import { pieceIdsSchema, slotOf } from '@/domain/outfit.ts'
import { wardrobeSchema } from '@/domain/wardrobe.ts'

import { MOCK_DATABASE_NAME, openDatabase, type AppDatabase } from '../database.ts'
import { readItems, storeItems } from '../items.ts'
import { mockHistory } from './mock-history.ts'
import { MOCK_ITEMS, MOCK_WARDROBES, type MockItem } from './mock-items.ts'

/** Open any screen with `?mock=<name>` to start from that wardrobe. */
const MOCK_STARTS: ReadonlyMap<string, readonly MockItem[]> = new Map([
  ['full', MOCK_ITEMS],
  ['photos', MOCK_ITEMS.map((item) => ({ ...item, isPhoto: true as const }))],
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
  if (items.length > 0) await storeMockHistory(database, Date.now())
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
    items.map(async ({ drawing, isPhoto, wardrobe = 'City flat', ...properties }, index) => {
      const item = itemSchema.parse({
        ...properties,
        id: mockId('a', index),
        wardrobeId: wardrobes.find(({ name }) => name === wardrobe)?.id,
        drawingId: mockId('b', index),
        ...(!isPhoto && { figure: mockFigure(drawing, properties.type) }),
      })

      await storeItems(database, [item], new Map([[item.drawingId, mockDrawing(drawing)]]))
    }),
  )
}

/** Eight weeks of outfits, up to the day before this time. */
export async function storeMockHistory(database: AppDatabase, now: number): Promise<void> {
  const items = await readItems(database)

  await Promise.all(
    mockHistory(now).flatMap(({ day, outfits }) =>
      outfits.map(({ occasion, names }) => {
        const worn = names.map((name) => findByName(name, items))
        const pieces = worn.filter((item) => !isAccessory(item))

        return database.put('worn', {
          day,
          occasion,
          pieces: pieceIdsSchema.parse(
            Object.fromEntries(pieces.map((item) => [slotOf(item), item.id])),
          ),
          accessories: worn.filter(isAccessory).map(({ id }) => id),
        })
      }),
    ),
  )
}

function findByName(name: string, items: readonly Item[]): Item {
  const item = items.find((other) => other.name === name)
  if (!item) throw new Error(`There is no mock item named ${name}.`)

  return item
}

const isAccessory = (item: Item) => isAccessorySlot(slotOf(item))

export function mockDrawing(name: string): Blob {
  return new Blob([readDrawing(name)], { type: 'image/svg+xml' })
}

function readDrawing(name: string): string {
  const svg = DRAWINGS[`/src/assets/drawings/${name}.svg`]
  if (!svg) throw new Error(`There is no drawing named ${name}.`)

  return svg
}

const JACKET_OPENING = [
  [108, 84],
  [132, 84],
  [130, 104],
  [135, 160],
  [138, 306],
  [102, 306],
  [105, 160],
  [110, 104],
]

const OPENINGS: Partial<Record<ItemType, number[][]>> = {
  sweater: [
    [99, 84],
    [141, 84],
    [138, 97],
    [131, 105],
    [125.5, 108.5],
    [120, 109.5],
    [114.5, 108.5],
    [109, 105],
    [102, 97],
  ],
  'half-zip': [
    [104, 80],
    [112, 83.5],
    [128, 83.5],
    [136, 80],
    [133, 92],
    [121.5, 158],
    [118.5, 158],
    [107, 92],
  ],
  blazer: [
    [108, 84],
    [132, 84],
    [132, 104],
    [121, 224],
    [119, 224],
    [108, 104],
  ],
  'zip-sweatshirt': JACKET_OPENING,
  vest: JACKET_OPENING,
  jacket: JACKET_OPENING,
  coat: [
    [108, 84],
    [132, 84],
    [129, 104],
    [134, 176],
    [139, 408],
    [101, 408],
    [106, 176],
    [111, 104],
  ],
}

/** The mock clothes were drawn on the figure itself, so the `viewBox` of each one is its place there. */
export function mockFigure(drawing: string, type: ItemType): FigurePlace {
  const [, viewBox = ''] = readDrawing(drawing).match(/viewBox="([^"]+)"/) ?? []
  const [x, y, width = 0, height] = viewBox.split(' ').map(Number)

  return figurePlaceSchema.parse({
    x,
    y,
    // A pair of gloves is one drawing, and its place is that of the left one.
    width: type === 'gloves' ? width / 2 : width,
    height,
    opening: OPENINGS[type],
  })
}

/** The same item or wardrobe keeps its id in every tab, so a link to it keeps working. */
export function mockId(kind: '8' | '9' | 'a' | 'b', index: number): string {
  return `00000000-0000-4000-${kind}000-${String(index).padStart(12, '0')}`
}

/** All of them in the first wardrobe, with a name that tells them apart. */
function copyOf(item: MockItem, copy: number): MockItem {
  return { ...item, name: copy === 1 ? item.name : `${item.name} ${copy}`, wardrobe: 'City flat' }
}
