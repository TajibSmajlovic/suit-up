import { strToU8, zipSync } from 'fflate'

import type { ItemType } from '@/domain/item-types.ts'

import { shrinkPicture } from '../picture-file.ts'
import { MOCK_ITEMS } from './mock-items.ts'
import { mockDrawing, mockFigure, mockId } from './mock-wardrobe.ts'

/** `drawing` names a file in `src/assets/drawings/`. */
type MockPackagedItem = Readonly<{
  drawing?: string
  name: string
  type: ItemType
  [property: string]: unknown
}>

/** Two of the mock clothes with something else about them. */
const CHANGED_ITEMS: readonly MockPackagedItem[] = [
  { ...mockItem('Camel coat'), warmth: 'medium', occasions: ['work'] },
  { ...mockItem('Navy umbrella'), secondaryColor: 'white', material: 'other' },
]

/** One that looks like the light blue shirt, clear ones, unsure ones, and ones with a part missing. */
const NEW_ITEMS: readonly MockPackagedItem[] = [
  { ...mockItem('Light blue shirt'), name: 'Light blue cotton shirt', formality: 3 },
  {
    drawing: 'white-shirt',
    name: 'White shirt',
    type: 'shirt',
    primaryColor: 'white',
    pattern: 'solid',
    material: 'cotton',
    warmth: 'light',
    formality: 4,
    occasions: ['work', 'date'],
  },
  {
    drawing: 'black-t-shirt',
    name: 'Black T-shirt',
    type: 't-shirt',
    primaryColor: 'black',
    pattern: 'solid',
    material: 'cotton',
    warmth: 'light',
    formality: 2,
    occasions: ['relax', 'date'],
  },
  {
    drawing: 'beige-trousers',
    name: 'Beige trousers',
    type: 'trousers',
    primaryColor: 'beige',
    pattern: 'solid',
    material: 'cotton',
    warmth: 'light',
    formality: 3,
    occasions: ['work', 'date'],
  },
  {
    drawing: 'black-leather-jacket',
    name: 'Black leather jacket',
    type: 'jacket',
    primaryColor: 'black',
    secondaryColor: null,
    pattern: 'solid',
    material: 'leather',
    warmth: 'medium',
    waterproofing: 'partial',
    formality: 3,
    occasions: ['date', 'relax'],
    needsReview: ['warmth', 'waterproofing'],
  },
  {
    drawing: 'navy-raincoat',
    name: 'Navy raincoat',
    type: 'coat',
    primaryColor: 'navy',
    pattern: 'solid',
    material: 'cotton',
    warmth: 'light',
    waterproofing: 'full',
    formality: 4,
    occasions: ['work'],
    needsReview: ['waterproofing'],
  },
  {
    name: 'Navy baseball cap',
    type: 'hat',
    primaryColor: 'navy',
    pattern: 'solid',
    material: 'cotton',
    warmth: 'light',
    formality: 1,
    occasions: ['relax'],
  },
  {
    drawing: 'navy-half-zip',
    name: 'Navy half-zip',
    type: 'half-zip',
    primaryColor: 'navy',
    pattern: 'solid',
    material: 'wool',
    warmth: 'medium',
    formality: 3,
    occasions: [],
  },
  {
    drawing: 'black-boots',
    name: 'Black boots',
    type: 'boots',
    primaryColor: 'black',
    pattern: 'glossy',
    material: 'leather',
    warmth: 'medium',
    waterproofing: 'partial',
    formality: 4,
    occasions: ['work', 'date'],
  },
]

/**
 * A package with every case that an import can meet. The full mock wardrobe has most of it already, and
 * for the empty one all of it is new.
 */
export async function createMockPackage(): Promise<Blob> {
  const ownedItems = MOCK_ITEMS.map(
    ({ name }) => CHANGED_ITEMS.find((changed) => changed.name === name) ?? mockItem(name),
  )
  const items = [...ownedItems, ...NEW_ITEMS]
  const drawings = new Set(items.flatMap(({ drawing }) => drawing ?? []))

  const contents = {
    version: 1,
    items: [
      ...ownedItems.map((item, index) => packItem(item, mockId('a', index))),
      ...NEW_ITEMS.map((item, index) => packItem(item, mockId('9', index))),
    ],
  }
  const pictures = await Promise.all(
    Array.from(drawings, async (name) => [pathOf(name), await packDrawing(name)] as const),
  )

  return new Blob([
    zipSync({
      'items.json': strToU8(JSON.stringify(contents, undefined, 2)),
      ...Object.fromEntries(pictures),
    }),
  ])
}

function packItem({ drawing, ...item }: MockPackagedItem, id: string) {
  if (drawing === undefined) return { ...item, id }

  return { ...item, id, drawing: pathOf(drawing), figure: mockFigure(drawing, item.type) }
}

async function packDrawing(name: string): Promise<Uint8Array> {
  const picture = await shrinkPicture(mockDrawing(name))
  if (!picture) throw new Error(`The drawing ${name} cannot be opened.`)

  return picture.bytes()
}

const pathOf = (drawing: string) => `images/${drawing}.webp`

/** A package knows nothing about statuses and wardrobes. */
function mockItem(name: string): MockPackagedItem {
  const item = MOCK_ITEMS.find((other) => other.name === name)
  if (!item) throw new Error(`There is no mock item named ${name}.`)
  const { status: _status, wardrobe: _wardrobe, ...described } = item

  return described
}
