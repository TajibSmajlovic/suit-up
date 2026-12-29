import { itemSchema, type Item, type ItemId, type ItemProperties } from './item.ts'

type Properties = Partial<Record<keyof ItemProperties, unknown>>

let made = 0

/** A clean black cotton item for every occasion, except for these properties. Only for tests. */
export function clothes(name: string, properties: Properties & Pick<Item, 'type'>): Item {
  made += 1

  return itemSchema.parse({
    id: `00000000-0000-4000-a000-${String(made).padStart(12, '0')}`,
    wardrobeId: '00000000-0000-4000-8000-000000000000',
    drawingId: '00000000-0000-4000-b000-000000000000',
    name,
    primaryColor: 'black',
    pattern: 'solid',
    material: 'cotton',
    formality: 3,
    occasions: ['work', 'date', 'relax'],
    status: 'clean',
    ...properties,
  })
}

/** What the items are called, for an outfit or a list that a test checks. */
export function namesOf(items: readonly Item[]): string[] {
  return items.map(({ name }) => name)
}

export function idsOf(...items: readonly Item[]): ItemId[] {
  return items.map(({ id }) => id)
}

/** The clothes of the examples in docs/product/suggestions.md. */
export const lightBlueShirt = clothes('light blue shirt', {
  type: 'shirt',
  primaryColor: 'light-blue',
  warmth: 'medium',
  formality: 4,
})
export const whiteTShirt = clothes('white t-shirt', {
  type: 't-shirt',
  primaryColor: 'white',
  warmth: 'light',
  formality: 2,
})
export const burgundySweater = clothes('burgundy sweater', {
  type: 'sweater',
  primaryColor: 'burgundy',
  warmth: 'warm',
})
export const navySweater = clothes('navy sweater', {
  type: 'sweater',
  primaryColor: 'navy',
  warmth: 'medium',
})
export const beigeChinos = clothes('beige chinos', {
  type: 'trousers',
  primaryColor: 'beige',
  warmth: 'light',
})
export const grayTrousers = clothes('gray trousers', {
  type: 'trousers',
  primaryColor: 'gray',
  warmth: 'medium',
  formality: 4,
})
export const darkJeans = clothes('dark jeans', {
  type: 'jeans',
  primaryColor: 'navy',
  warmth: 'medium',
  formality: 2,
})
export const brownBoots = clothes('brown boots', {
  type: 'boots',
  primaryColor: 'brown',
  warmth: 'medium',
  waterproofing: 'full',
})
export const blackShoes = clothes('black shoes', {
  type: 'shoes',
  warmth: 'medium',
  waterproofing: 'partial',
  formality: 5,
})
export const blackRaincoat = clothes('black raincoat', {
  type: 'coat',
  warmth: 'light',
  waterproofing: 'full',
  formality: 4,
})
export const oliveJacket = clothes('olive jacket', {
  type: 'jacket',
  primaryColor: 'olive',
  warmth: 'medium',
  waterproofing: 'full',
  formality: 2,
})
