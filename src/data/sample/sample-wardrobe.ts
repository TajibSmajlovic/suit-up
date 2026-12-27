import type * as z from 'zod'

import { itemSchema } from '@/domain/item.ts'

import { connect, type KlozetDatabase } from '../database.ts'
import { storeItem } from '../wardrobe.ts'

type SampleItem = DistributiveOmit<z.input<typeof itemSchema>, 'id' | 'drawingId'> & {
  drawing: string
}
type DistributiveOmit<T, Key extends PropertyKey> = T extends unknown ? Omit<T, Key> : never

const DRAWINGS = import.meta.glob<string>('/src/assets/drawings/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** One item of nearly every type, with all three statuses and one very long name. */
const SAMPLE_ITEMS: readonly SampleItem[] = [
  {
    drawing: 'white-t-shirt',
    name: 'White T-shirt',
    type: 't-shirt',
    primaryColor: 'white',
    pattern: 'solid',
    material: 'cotton',
    warmth: 'light',
    formality: 2,
    occasions: ['relax', 'date'],
    status: 'clean',
  },
  {
    drawing: 'light-blue-shirt',
    name: 'Light blue shirt',
    type: 'shirt',
    primaryColor: 'light-blue',
    pattern: 'solid',
    material: 'cotton',
    warmth: 'light',
    formality: 4,
    occasions: ['work', 'date'],
    status: 'clean',
  },
  {
    drawing: 'green-half-zip',
    name: 'Green half-zip',
    type: 'half-zip',
    primaryColor: 'green',
    pattern: 'solid',
    material: 'wool',
    warmth: 'medium',
    formality: 3,
    occasions: ['work', 'date', 'relax'],
    status: 'clean',
  },
  {
    drawing: 'navy-sweater',
    name: 'Navy merino sweater with a crew neck from the winter sale',
    type: 'sweater',
    primaryColor: 'navy',
    pattern: 'solid',
    material: 'wool',
    warmth: 'medium',
    formality: 3,
    occasions: ['work', 'date'],
    status: 'laundry',
  },
  {
    drawing: 'gray-sweatshirt',
    name: 'Gray sweatshirt',
    type: 'sweatshirt',
    primaryColor: 'gray',
    pattern: 'solid',
    material: 'cotton',
    warmth: 'medium',
    formality: 1,
    occasions: ['relax'],
    status: 'clean',
  },
  {
    drawing: 'gray-blazer',
    name: 'Gray blazer',
    type: 'blazer',
    primaryColor: 'gray',
    pattern: 'solid',
    material: 'wool',
    warmth: 'light',
    formality: 4,
    occasions: ['work', 'date'],
    status: 'clean',
  },
  {
    drawing: 'gore-tex-jacket',
    name: 'Rain jacket',
    type: 'jacket',
    primaryColor: 'green',
    pattern: 'solid',
    material: 'gore-tex',
    warmth: 'light',
    waterproofing: 'full',
    formality: 2,
    occasions: ['work', 'relax'],
    status: 'clean',
  },
  {
    drawing: 'camel-coat',
    name: 'Camel coat',
    type: 'coat',
    primaryColor: 'beige',
    pattern: 'solid',
    material: 'wool',
    warmth: 'warm',
    waterproofing: 'none',
    formality: 4,
    occasions: ['work', 'date'],
    status: 'stored',
  },
  {
    drawing: 'gray-trousers',
    name: 'Gray trousers',
    type: 'trousers',
    primaryColor: 'gray',
    pattern: 'solid',
    material: 'wool',
    warmth: 'medium',
    formality: 4,
    occasions: ['work', 'date'],
    status: 'clean',
  },
  {
    drawing: 'jeans',
    name: 'Blue jeans',
    type: 'jeans',
    primaryColor: 'blue',
    pattern: 'solid',
    material: 'denim',
    warmth: 'medium',
    formality: 2,
    occasions: ['date', 'relax'],
    status: 'clean',
  },
  {
    drawing: 'white-sneakers',
    name: 'White sneakers',
    type: 'sneakers',
    primaryColor: 'white',
    pattern: 'solid',
    material: 'leather',
    warmth: 'light',
    waterproofing: 'none',
    formality: 2,
    occasions: ['date', 'relax'],
    status: 'clean',
  },
  {
    drawing: 'brown-boots',
    name: 'Brown boots',
    type: 'boots',
    primaryColor: 'brown',
    pattern: 'solid',
    material: 'leather',
    warmth: 'medium',
    waterproofing: 'partial',
    formality: 3,
    occasions: ['work', 'date'],
    status: 'clean',
  },
  {
    drawing: 'wool-hat',
    name: 'Wool hat',
    type: 'hat',
    primaryColor: 'red',
    pattern: 'solid',
    material: 'wool',
    warmth: 'warm',
    formality: 2,
    occasions: ['work', 'date', 'relax'],
    status: 'clean',
  },
  {
    drawing: 'burgundy-scarf',
    name: 'Burgundy scarf',
    type: 'scarf',
    primaryColor: 'burgundy',
    pattern: 'solid',
    material: 'wool',
    warmth: 'medium',
    formality: 3,
    occasions: ['work', 'date', 'relax'],
    status: 'clean',
  },
  {
    drawing: 'leather-gloves',
    name: 'Leather gloves',
    type: 'gloves',
    primaryColor: 'black',
    pattern: 'solid',
    material: 'leather',
    warmth: 'medium',
    formality: 3,
    occasions: ['work', 'date', 'relax'],
    status: 'clean',
  },
  {
    drawing: 'brown-belt',
    name: 'Brown belt',
    type: 'belt',
    primaryColor: 'brown',
    pattern: 'solid',
    material: 'leather',
    formality: 3,
    occasions: ['work', 'date'],
    status: 'clean',
  },
  {
    drawing: 'sunglasses',
    name: 'Sunglasses',
    type: 'glasses',
    primaryColor: 'black',
    pattern: 'solid',
    formality: 3,
    occasions: ['work', 'date', 'relax'],
    status: 'clean',
  },
  {
    drawing: 'watch',
    name: 'Watch',
    type: 'watch',
    primaryColor: 'brown',
    pattern: 'solid',
    material: 'leather',
    formality: 4,
    occasions: ['work', 'date'],
    status: 'clean',
  },
  {
    drawing: 'leather-bag',
    name: 'Leather bag',
    type: 'bag',
    primaryColor: 'brown',
    pattern: 'solid',
    material: 'leather',
    formality: 3,
    occasions: ['work'],
    status: 'clean',
  },
  {
    drawing: 'navy-umbrella',
    name: 'Navy umbrella',
    type: 'umbrella',
    primaryColor: 'navy',
    pattern: 'solid',
    material: 'synthetic',
    formality: 3,
    occasions: ['work', 'date', 'relax'],
    status: 'clean',
  },
]

/** Opening any screen with `?sample` in the address fills the wardrobe. Development only. */
export async function loadSampleOnRequest(): Promise<void> {
  if (!new URLSearchParams(window.location.search).has('sample')) return

  await loadSample(await connect())
}

/** Ids are fixed, so loading the sample twice leaves the same wardrobe. */
export async function loadSample(database: KlozetDatabase): Promise<void> {
  await Promise.all(
    SAMPLE_ITEMS.map(async ({ drawing, ...properties }, index) => {
      const svg = DRAWINGS[`/src/assets/drawings/${drawing}.svg`]
      if (!svg) throw new Error(`There is no drawing named ${drawing}.`)

      const item = itemSchema.parse({
        ...properties,
        id: sampleId('a', index),
        drawingId: sampleId('b', index),
      })

      await storeItem(database, item, new Blob([svg], { type: 'image/svg+xml' }))
    }),
  )
}

function sampleId(kind: 'a' | 'b', index: number): string {
  return `00000000-0000-4000-${kind}000-${String(index).padStart(12, '0')}`
}
