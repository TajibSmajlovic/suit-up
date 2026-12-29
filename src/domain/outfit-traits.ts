import { isAccessorySlot, type ItemType, type MainSlot } from './item-types.ts'
import { COLORS, type Color, type Item, type ItemProperties } from './item.ts'
import { hasVisiblePattern, isPlainDenim, isStrongPattern, slotOf } from './outfit.ts'
import {
  CLO,
  DARK_UP_TO,
  LEAST_FRESH,
  LOOKS,
  REST_DAYS,
  SAME_LIGHTNESS,
  WARM_COLORS,
} from './suggestion-rules.ts'
import type { WearByItem } from './worn.ts'

/** What counts about one piece, or about several of them together. */
export type SharedTraits = Readonly<{
  pieces: number
  /** From `LEAST_FRESH` to 1 for each piece. */
  freshness: number
  mostFormal: number
  leastFormal: number
  totalFormality: number
  patterns: number
  strongPatterns: number
  denim: number
  /** One bit for each color that is not neutral, so that a repeated color counts once. */
  bright: number
  muted: number
  warmColors: number
}>

/** Worked out once for each item, because a wardrobe has millions of combinations. */
export type Traits = SharedTraits &
  Readonly<{
    type: ItemType | 'none'
    clo: number
    /** Compared with others of its type. */
    warmth: ItemProperties['warmth'] | 'none'
    color: Color | 'none'
    bulk: ItemProperties['bulk']
    layerRoom: ItemProperties['layerRoom']
    neckline: ItemProperties['neckline']
    zipStyle: ItemProperties['zipStyle']
    hasGraphic: boolean
    fitsOverBlazer: boolean | undefined
    lightness: number
    waterproofing: ItemProperties['waterproofing']
  }>

/** What is worn under an outer layer. */
export type InsidePieces = Readonly<Record<Exclude<MainSlot, 'outer'>, Traits>>

/** A layer that is left out changes nothing about the rest. */
const NO_LAYER: Traits = {
  type: 'none',
  clo: 0,
  warmth: 'none',
  color: 'none',
  bulk: undefined,
  layerRoom: undefined,
  neckline: undefined,
  zipStyle: undefined,
  hasGraphic: false,
  fitsOverBlazer: undefined,
  pieces: 0,
  freshness: 0,
  mostFormal: 0,
  leastFormal: Infinity,
  totalFormality: 0,
  patterns: 0,
  strongPatterns: 0,
  denim: 0,
  bright: 0,
  muted: 0,
  warmColors: 0,
  lightness: 0,
  waterproofing: 'none',
}

const AUTO_BULK = { light: 'thin', medium: 'regular', warm: 'bulky' } as const

export function traitsOf(item: Item | undefined, wear?: WearByItem): Traits {
  if (!item) return NO_LAYER

  const { type, formality, primaryColor: color } = item
  // No type has all of these.
  const { warmth, bulk, layerRoom, fitsOverBlazer, waterproofing }: Partial<ItemProperties> = item

  return {
    type,
    clo: cloOf(item),
    warmth: warmth ?? 'none',
    color,
    bulk: bulk ?? (warmth && AUTO_BULK[warmth]),
    layerRoom,
    neckline: sweaterNeck(item),
    zipStyle: zipStyle(item),
    hasGraphic: item.hasGraphic === true,
    fitsOverBlazer,
    pieces: 1,
    freshness: freshnessOf(item, wear),
    mostFormal: formality,
    leastFormal: formality,
    totalFormality: formality,
    patterns: Number(hasVisiblePattern(item)),
    strongPatterns: Number(isStrongPattern(item)),
    denim: Number(type === 'jeans' || item.material === 'denim'),
    ...colorBits(item),
    warmColors: Number(WARM_COLORS.has(color)),
    lightness: LOOKS[color].lightness,
    waterproofing: waterproofing ?? 'none',
  }
}

function colorBits(item: Item): Pick<Traits, 'bright' | 'muted'> {
  const { strength } = LOOKS[item.primaryColor]
  const bit = isPlainDenim(item) ? 0 : 1 << COLORS.indexOf(item.primaryColor)

  return { bright: strength === 'bright' ? bit : 0, muted: strength === 'muted' ? bit : 0 }
}

// Explicit choices win. For older wardrobes recognise only garment terms, never a specific item.
function sweaterNeck(item: Item) {
  if (item.type !== 'sweater') return undefined
  if (item.neckline) return item.neckline
  if (/\bhenley\b|\bdugmad|\bbutton[ -]neck\b/iu.test(item.name)) return 'buttoned'
  if (/\bv[ -]?(?:neck|izrez)\b/iu.test(item.name)) return 'v-neck'
  return 'crew'
}

function zipStyle(item: Item) {
  if (item.type !== 'zip-sweatshirt') return undefined
  if (item.zipStyle) return item.zipStyle
  const sporty =
    item.hasGraphic ||
    item.formality === 1 ||
    hasVisiblePattern(item) ||
    /\b(?:flis|fleece|hoodie|hooded|kapuljač)/iu.test(item.name)
  return sporty ? 'sport' : 'plain'
}

/** Grows evenly while the item rests. */
function freshnessOf(item: Item, wear: WearByItem | undefined): number {
  const daysAgo = wear?.get(item.id)?.lastDaysAgo
  const slot = slotOf(item)
  if (daysAgo === undefined || isAccessorySlot(slot)) return 1
  const rested = Math.min(1, Math.max(0, daysAgo / REST_DAYS[slot]))

  return LEAST_FRESH + (1 - LEAST_FRESH) * rested
}

/** The accessories have warmth too, but they are chosen by the temperature alone. */
function cloOf(item: Item): number {
  return 'warmth' in item && hasClo(item.type) ? CLO[item.type][item.warmth] : 0
}

const hasClo = (type: ItemType): type is keyof typeof CLO => Object.hasOwn(CLO, type)

export const isAlikeInLightness = (one: Traits, other: Traits): boolean =>
  Math.abs(one.lightness - other.lightness) < SAME_LIGHTNESS

export const areBothDark = (one: Traits, other: Traits): boolean =>
  one.lightness <= DARK_UP_TO && other.lightness <= DARK_UP_TO
