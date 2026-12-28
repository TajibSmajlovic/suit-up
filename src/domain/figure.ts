import type { Slot } from './item-types.ts'
import type { FigurePlace, Item } from './item.ts'
import { piecesOf, slotOf, type Outfit } from './outfit.ts'

/** The size of the figure, in the units of every drawing that it wears. */
export const FIGURE = { width: 240, height: 600 }

/** From the back to the front. */
const LAYERS: readonly Slot[] = [
  'footwear',
  'base',
  'bottom',
  'belt',
  'middle',
  'outer',
  'scarf',
  'glasses',
  'hat',
  'gloves',
  'watch',
  'bag',
  'umbrella',
]

/**
 * What the other clothes hide of a piece:
 * - `none`: nothing.
 * - `tucked`: what goes into the trousers.
 * - `sleeves`: the arms, so that a wide shirt does not stick out of a narrow sweater.
 * - `covered`: both.
 */
export type Hidden = 'none' | 'tucked' | 'sleeves' | 'covered'

export type WornItem = Item & { figure: FigurePlace }

export type FigureLayer = Readonly<{ item: WornItem; hidden: Hidden }>

const isWearable = (item: Item): item is WornItem => item.figure !== undefined

/**
 * What the figure wears, from the back to the front. An accessory without a real drawing is left out.
 *
 * @returns nothing when a piece of the outfit has no real drawing. A half-dressed figure would be a wrong answer.
 */
export function dress(outfit: Outfit, accessories: readonly Item[]): FigureLayer[] | undefined {
  const pieces = piecesOf(outfit)
  if (!pieces.every(isWearable)) return undefined

  const { base, middle, outer } = outfit
  const hasSleevesOver = middle !== undefined || (outer !== undefined && outer.type !== 'vest')
  const isTuckedIn = middle !== undefined || base.type !== 'turtleneck'
  const order = (item: Item) =>
    // A top that is not tucked in falls over the trousers and the belt.
    item === base && !isTuckedIn ? LAYERS.indexOf('belt') + 0.5 : LAYERS.indexOf(slotOf(item))

  return [...pieces, ...accessories.filter(isWearable)]
    .toSorted((one, other) => order(one) - order(other))
    .map((item) => ({
      item,
      hidden: slotOf(item) === 'base' ? hiddenOf(isTuckedIn, hasSleevesOver) : 'none',
    }))
}

function hiddenOf(isTuckedIn: boolean, hasSleevesOver: boolean): Hidden {
  if (isTuckedIn) return hasSleevesOver ? 'covered' : 'tucked'

  return hasSleevesOver ? 'sleeves' : 'none'
}
