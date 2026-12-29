import { isAccessorySlot, type Slot } from './item-types.ts'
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
 * - `tucked`: the part of a top that goes into the trousers.
 * - `sleeves`: the arms and the shoulders, so that they do not show beside those of what is over them.
 * - `covered`: both.
 * - `shaft`: the part of a boot that goes into the trousers.
 * - `cuffs`: the part of the gloves that goes into the sleeves.
 * - `back`: the part of a scarf that goes behind the neck.
 */
export type Hidden = 'none' | 'tucked' | 'sleeves' | 'covered' | 'shaft' | 'cuffs' | 'back'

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
  const isUnderSleeves = outer !== undefined && outer.type !== 'vest'
  const isTuckedIn = middle !== undefined || base.type !== 'turtleneck'
  // The wide sleeve of a jacket ends over the glove. A narrow one goes into it.
  const areCuffsHidden = (item: Item) => item.type === 'gloves' && isUnderSleeves
  const order = (item: Item) => {
    // A top that is not tucked in falls over the trousers and the belt.
    if (item === base && !isTuckedIn) return LAYERS.indexOf('belt') + 0.5
    if (areCuffsHidden(item)) return LAYERS.indexOf('outer') - 0.5

    return LAYERS.indexOf(slotOf(item))
  }

  const hiddenOf = (item: Item): Hidden => {
    if (item.type === 'boots') return 'shaft'
    if (item.type === 'scarf') return 'back'
    if (areCuffsHidden(item)) return 'cuffs'
    if (item === middle) return isUnderSleeves ? 'sleeves' : 'none'
    if (item !== base) return 'none'
    if (middle !== undefined || isUnderSleeves) return isTuckedIn ? 'covered' : 'sleeves'

    return isTuckedIn ? 'tucked' : 'none'
  }

  return [...pieces, ...accessories.filter(isWearable)]
    .toSorted((one, other) => order(one) - order(other))
    .map((item) => ({ item, hidden: hiddenOf(item) }))
}

/** When a piece is put on: the clothes from the inside out, and then the accessories, each counted from 0. */
export function orderIn(layers: readonly FigureLayer[], item: Item): number {
  const isAccessory = isAccessorySlot(slotOf(item))

  return layers
    .filter((layer) => isAccessorySlot(slotOf(layer.item)) === isAccessory)
    .findIndex((layer) => layer.item.id === item.id)
}
