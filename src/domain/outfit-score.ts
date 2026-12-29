import type { Outlook } from './forecast.ts'
import { isAccessorySlot, type ItemType, type MainSlot } from './item-types.ts'
import { COLORS, type Color, type Item, type ItemProperties, type Occasion } from './item.ts'
import {
  hasVisiblePattern,
  isPlainDenim,
  isStrongPattern,
  layersFit,
  slotOf,
  type Outfit,
} from './outfit.ts'
import {
  BLAZER_LIFTS,
  CLO,
  COLD_FEET_BELOW,
  DARK_COLLAR_BELOW,
  DARK_UP_TO,
  FORMALITY_CLASH,
  FORMALITY_TARGET,
  FROST_BELOW,
  INDOOR_SHARE,
  LEAST_FRESH,
  LOOKS,
  LOST_COLOR,
  LOST_POINTS,
  neededClo,
  POINTS,
  POINTS_PER_FORMALITY_LEVEL,
  REST_DAYS,
  SAME_LIGHTNESS,
  STYLE_COST,
  TOO_COLD,
  TOO_WARM,
  TOO_WARM_WITHOUT_OUTER,
  UNDERWEAR_CLO,
  WARM_COLORS,
  WINTER_LOWER_CLO,
  WARMEST_HOUR_WITHOUT_OUTER,
} from './suggestion-rules.ts'
import type { WearByItem } from './worn.ts'

export type Weather = Pick<Outlook, 'coldest' | 'warmest' | 'sky' | 'wet'>

/** Points from 0 to 100, or why the outfit is out of the question. */
export type Verdict = number | 'clash' | 'too-cold' | 'too-warm'

/** @param wear Leave it out to judge how the clothes go together, whenever they were worn. */
export function rateOutfit(
  outfit: Outfit,
  { weather, occasion }: { weather: Weather; occasion: Occasion },
  wear?: WearByItem,
): Verdict {
  return rate(
    insideOfOutfit(outfit, wear),
    traitsOf(outfit.outer, wear),
    demandsOf(weather),
    occasion,
  )
}

const insideOfOutfit = ({ base, middle, bottom, footwear }: Outfit, wear?: WearByItem): Inside =>
  insideOf({
    base: traitsOf(base, wear),
    middle: traitsOf(middle, wear),
    bottom: traitsOf(bottom, wear),
    footwear: traitsOf(footwear, wear),
  })

/** What counts about one piece, or about several of them together. */
type SharedTraits = Readonly<{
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

const AUTO_BULK = { light: 'thin', medium: 'regular', warm: 'bulky' } as const

export function traitsOf(item: Item | undefined, wear?: WearByItem): Traits {
  if (!item) return NO_LAYER

  const { type, formality, primaryColor: color } = item
  const isDenim = type === 'jeans' || item.material === 'denim'
  const { lightness, strength } = LOOKS[color]
  const bit = isPlainDenim(item) ? 0 : 1 << COLORS.indexOf(color)

  return {
    type,
    clo: cloOf(item),
    warmth: 'warmth' in item ? item.warmth : 'none',
    color,
    bulk: ('bulk' in item && item.bulk) || ('warmth' in item ? AUTO_BULK[item.warmth] : undefined),
    layerRoom: 'layerRoom' in item ? item.layerRoom : undefined,
    neckline: sweaterNeck(item),
    zipStyle: zipStyle(item),
    hasGraphic: item.hasGraphic === true,
    fitsOverBlazer: 'fitsOverBlazer' in item ? item.fitsOverBlazer : undefined,
    pieces: 1,
    freshness: freshnessOf(item, wear),
    mostFormal: formality,
    leastFormal: formality,
    totalFormality: formality,
    patterns: Number(hasVisiblePattern(item)),
    strongPatterns: Number(isStrongPattern(item)),
    denim: Number(isDenim),
    bright: strength === 'bright' ? bit : 0,
    muted: strength === 'muted' ? bit : 0,
    warmColors: Number(WARM_COLORS.has(color)),
    lightness,
    waterproofing: 'waterproofing' in item ? item.waterproofing : 'none',
  }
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

/** What the weather asks of an outfit. */
export type Demands = Readonly<{
  clo: number
  cloWithoutOuter: number
  isWet: boolean
  hasColdFeet: boolean
  frost: boolean
}>

export function demandsOf({ coldest, warmest, wet }: Weather): Demands {
  return {
    clo: neededClo(coldest),
    cloWithoutOuter: neededClo(warmest),
    isWet: wet !== undefined,
    hasColdFeet: coldest < COLD_FEET_BELOW,
    frost: coldest < FROST_BELOW,
  }
}

type InsidePieces = Readonly<Record<Exclude<MainSlot, 'outer'>, Traits>>

/** An outfit without its outer layer, worked out once for all the layers that can go over it. */
export type Inside = Readonly<{
  pieces: InsidePieces
  traits: SharedTraits
  clo: number
  frostClo: number
  smartCasualLift: number
  /** The share of the points for colors that is lost when the top and the bottom look like one piece. */
  lostToLikeness: number
  /** Points that are lost whatever goes over it and whatever the weather is. */
  lostPoints: number
  /** It has one piece in a warm color, which waits for an outer layer in one. */
  hasLoneWarmColor: boolean
}>

export function insideOf(pieces: InsidePieces): Inside {
  const { base, middle, bottom, footwear } = pieces
  const top = middle.type === 'none' ? base : middle
  const torso = UNDERWEAR_CLO + base.clo + middle.clo
  const upper = together(liftedBy(middle, base), middle)

  return {
    pieces,
    traits: together(upper, together(bottom, footwear)),
    clo: torso + bottom.clo + footwear.clo,
    frostClo:
      torso +
      Math.min(bottom.clo, WINTER_LOWER_CLO.bottom) +
      Math.min(footwear.clo, WINTER_LOWER_CLO.footwear),
    smartCasualLift: smartCasualLift(pieces, upper),
    lostToLikeness: likenessOf(top, bottom),
    lostPoints: lostInside(pieces),
    hasLoneWarmColor: hasLoneWarmColor(pieces),
  }
}

// Count the casual pieces that dress up together. Keep their actual levels for clash checks.
function smartCasualLift({ base, middle, bottom, footwear }: InsidePieces, upper: SharedTraits) {
  if (footwear.type === 'sneakers' || footwear.leastFormal < 3) return 0
  if (
    bottom.type === 'jeans' &&
    bottom.mostFormal === 2 &&
    (bottom.color === 'navy' || bottom.color === 'black') &&
    bottom.patterns === 0 &&
    !bottom.hasGraphic &&
    upper.leastFormal >= 3 &&
    (middle.type === 'blazer' || base.type === 'shirt')
  )
    return 1

  if (
    middle.zipStyle === 'plain' &&
    (base.type === 't-shirt' || base.type === 'long-sleeve') &&
    upper.leastFormal === 2 &&
    upper.patterns === 0 &&
    !base.hasGraphic &&
    !middle.hasGraphic &&
    bottom.type === 'trousers' &&
    bottom.leastFormal >= 3
  )
    return Number(base.leastFormal === 2) + Number(middle.leastFormal === 2)

  return 0
}

/** A t-shirt or a casual jacket looks more formal with a blazer. */
function liftedBy(middle: Traits, piece: Traits): Traits {
  if (middle.type !== 'blazer' || piece.type === 'none') return piece
  if (piece.mostFormal >= middle.mostFormal) return piece

  return {
    ...piece,
    mostFormal: piece.mostFormal + BLAZER_LIFTS,
    leastFormal: piece.leastFormal + BLAZER_LIFTS,
    totalFormality: piece.totalFormality + BLAZER_LIFTS,
  }
}

function likenessOf(top: Traits, bottom: Traits): number {
  if (Math.abs(top.lightness - bottom.lightness) >= SAME_LIGHTNESS) return 0
  const areDark = top.lightness <= DARK_UP_TO && bottom.lightness <= DARK_UP_TO

  return areDark ? LOST_COLOR.darkTopLikeBottom : LOST_COLOR.topLikeBottom
}

function together(one: SharedTraits, other: SharedTraits): SharedTraits {
  return {
    pieces: one.pieces + other.pieces,
    freshness: one.freshness + other.freshness,
    mostFormal: Math.max(one.mostFormal, other.mostFormal),
    leastFormal: Math.min(one.leastFormal, other.leastFormal),
    totalFormality: one.totalFormality + other.totalFormality,
    patterns: one.patterns + other.patterns,
    strongPatterns: one.strongPatterns + other.strongPatterns,
    denim: one.denim + other.denim,
    bright: one.bright | other.bright,
    muted: one.muted | other.muted,
    warmColors: one.warmColors + other.warmColors,
  }
}

export function rate(inside: Inside, outer: Traits, demands: Demands, occasion: Occasion): Verdict {
  if (!layersFit(inside.pieces.middle, outer)) return 'clash'
  const outside = liftedBy(inside.pieces.middle, outer)
  const all = together(inside.traits, outside)
  if (isClash(all)) return 'clash'

  const warmth = warmthShare(inside, outer, demands)
  if (typeof warmth !== 'number') return warmth

  const points =
    POINTS.warmth * warmth +
    POINTS.colors * colorShare(all, inside.lostToLikeness) +
    formalityPoints(inside, all, occasion, outside) +
    POINTS.freshness * (all.freshness / all.pieces) -
    inside.lostPoints -
    lostForOccasion(inside.pieces, occasion) -
    styleCost[occasion](inside.pieces, outer) -
    lostWithOuter(inside, outer, demands)

  // Clothes that the owner locked can lose more than they have, and still are an answer.
  return Math.max(0, points)
}

/** More pieces never make up for it, so whoever tries combinations can stop early. */
export function isClash(traits: SharedTraits): boolean {
  return formalityRange(traits) >= FORMALITY_CLASH || traits.strongPatterns > 1
}

const formalityRange = ({ mostFormal, leastFormal }: SharedTraits) => mostFormal - leastFormal

function formalityPoints(
  inside: Inside,
  all: SharedTraits,
  occasion: Occasion,
  outer: Traits,
): number {
  const { traits: indoors } = inside
  const lift = occasion === 'relax' ? 0 : inside.smartCasualLift
  const whole = formalityMatch(all, occasion, outer.leastFormal >= 3 ? lift : 0)
  const share = INDOOR_SHARE[occasion]
  if (share === 0 || indoors.pieces === all.pieces) return whole

  return whole + share * (formalityMatch(indoors, occasion, lift) - whole)
}

function formalityMatch(all: SharedTraits, occasion: Occasion, lift: number): number {
  const { min, max } = FORMALITY_TARGET[occasion]
  const average = (all.totalFormality + lift) / all.pieces
  const distance = Math.max(0, min - average, average - max)
  const match = lift > 0 || formalityRange(all) < FORMALITY_CLASH - 1 ? 1 : 0.5

  return Math.max(0, POINTS.formality * match - POINTS_PER_FORMALITY_LEVEL * distance)
}

function warmthShare(
  { clo, frostClo }: Inside,
  outer: Traits,
  demands: Demands,
): number | 'too-cold' | 'too-warm' {
  const over = (demands.frost ? frostClo : clo) + outer.clo - demands.clo
  const overWithoutOuter = clo - demands.cloWithoutOuter

  if (-over > TOO_COLD.to) return 'too-cold'
  if (overWithoutOuter > TOO_WARM_WITHOUT_OUTER.most) return 'too-warm'

  const share = over < 0 ? shareLeft(-over, TOO_COLD) : shareLeft(over, TOO_WARM)
  // Whoever wears an outer layer can take it off in the warmest hour.
  const warmestShare = shareLeft(overWithoutOuter, TOO_WARM_WITHOUT_OUTER)

  return outer.type === 'none'
    ? share * (1 - WARMEST_HOUR_WITHOUT_OUTER * (1 - warmestShare))
    : share * warmestShare
}

export function feelsCold(inside: Inside, outer: Traits, demands: Demands): boolean {
  const clo = demands.frost ? inside.frostClo : inside.clo
  return demands.clo - clo - outer.clo > TOO_COLD.from
}

/** How an outfit that is good enough will feel: a little cold, a little warm, or just right. */
export function feelOf(outfit: Outfit, weather: Weather): 'cold' | 'right' | 'warm' {
  const demands = demandsOf(weather)
  const inside = insideOfOutfit(outfit)

  if (feelsCold(inside, traitsOf(outfit.outer), demands)) return 'cold'

  return inside.clo - demands.cloWithoutOuter > TOO_WARM_WITHOUT_OUTER.from ? 'warm' : 'right'
}

/** All of it up to `from`, and nothing from `to` on. */
function shareLeft(distance: number, { from, to }: { from: number; to: number }): number {
  return Math.min(1, Math.max(0, (to - distance) / (to - from)))
}

function colorShare(
  { bright, muted, patterns, denim }: SharedTraits,
  lostToLikeness: number,
): number {
  const brightColors = countBits(bright)
  const colors = brightColors + countBits(muted)

  const share =
    1 -
    LOST_COLOR.secondBright * Math.max(0, brightColors - 1) -
    LOST_COLOR.thirdColor * Math.max(0, colors - 2) -
    LOST_COLOR.secondPattern * Math.max(0, patterns - 1) -
    (colors === 0 ? LOST_COLOR.onlyNeutral : 0) -
    lostToLikeness -
    (denim > 1 ? LOST_COLOR.denimOnDenim : 0)

  return Math.max(0, share)
}

const styleCost = {
  work({ base, middle, bottom, footwear }, outer) {
    const cost = STYLE_COST.work
    const sneakers = footwear.type === 'sneakers'
    const tee = base.type === 't-shirt' || base.type === 'long-sleeve'
    const tailored = middle.type === 'blazer' || outer.type === 'coat'
    const preferShirt = base.type === 'polo' || (base.type === 'turtleneck' && tailored)
    const casualBottom = bottom.type === 'shorts' || (bottom.type === 'jeans' && sneakers)
    return (
      (tee ? cost.tee : preferShirt ? cost.poloOrRollNeck : 0) +
      (casualBottom ? cost.casualBottom : 0) +
      (sneakers ? cost.sneakers : 0)
    )
  },
  date({ base, middle, footwear }) {
    const cost = STYLE_COST.date
    const top = middle.type === 'none' ? base : middle
    const hasDetail =
      top.patterns > 0 ||
      top.muted !== 0 ||
      top.bright !== 0 ||
      top.type === 'blazer' ||
      base.type === 'turtleneck'
    return (
      goingOutTopCost(base, middle) +
      (hasDetail ? 0 : cost.noAccent) +
      (footwear.type === 'boots' ? 0 : cost.otherFootwear)
    )
  },
  relax({ base, middle, bottom, footwear }, outer) {
    const cost = STYLE_COST.relax
    const visibleShirt = middle.type === 'none' && base.type === 'shirt'
    return (
      (middle.type === 'blazer' ? cost.blazer : visibleShirt ? cost.shirt : 0) +
      (bottom.type === 'trousers' ? cost.trousers : 0) +
      (footwear.type === 'sneakers' ? 0 : cost.otherFootwear) +
      (outer.type === 'coat' ? cost.coat : 0)
    )
  },
} satisfies Record<Occasion, (pieces: InsidePieces, outer: Traits) => number>

function goingOutTopCost(base: Traits, middle: Traits): number {
  const cost = STYLE_COST.date
  if (middle.zipStyle === 'plain') return cost.plainTop
  if (middle.type === 'sweatshirt' || middle.type === 'zip-sweatshirt') return cost.sportswear
  if (middle.type === 'half-zip' || base.type === 'shirt') return cost.officeTop
  if (base.type === 'turtleneck' || base.type === 'polo') return 0
  return cost.plainTop
}

function lostForOccasion({ base, middle }: InsidePieces, occasion: Occasion): number {
  if (middle.type === 'half-zip' && base.type === 'polo' && base.warmth === 'light')
    return LOST_POINTS.lightPoloUnderHalfZip
  if (occasion === 'relax') return 0
  if (middle.type === 'half-zip') {
    if (base.type === 'polo') return LOST_POINTS.poloUnderHalfZip
    if (base.type === 't-shirt' || base.type === 'long-sleeve')
      return LOST_POINTS.halfZipWithoutCollar
  }
  if (occasion === 'work' && (middle.type === 'sweatshirt' || middle.type === 'zip-sweatshirt')) {
    return middle.zipStyle === 'plain' ? LOST_POINTS.plainZipAtWork : LOST_POINTS.sportswearAtWork
  }

  return 0
}

function lostInside({ base, middle, bottom, footwear }: InsidePieces): number {
  const isBlazer = middle.type === 'blazer'
  const isSweater = middle.type !== 'none' && !isBlazer
  const coversTurtleneck =
    base.type === 'turtleneck' && (isSweater || (isBlazer && base.bulk === 'bulky'))
  const isBrownWithBlack = footwear.color === 'brown' && bottom.color === 'black'
  const isBlackWithWarmColor =
    footwear.color === 'black' && footwear.type !== 'sneakers' && bottom.warmColors > 0

  return (
    (isBlazer && base.hasGraphic ? LOST_POINTS.graphicUnderBlazer : 0) +
    (coversTurtleneck ? LOST_POINTS.turtleneckUnderMiddle : 0) +
    (isBlazer && base.type === 'turtleneck' && base.mostFormal <= 2 && base.bulk !== 'thin'
      ? LOST_POINTS.casualRollNeckUnderBlazer
      : 0) +
    layerCost(base, middle) +
    necklineCost(base, middle) +
    (isBrownWithBlack ? LOST_POINTS.brownFootwearWithBlack : 0) +
    (isBlackWithWarmColor ? LOST_POINTS.blackFootwearWithWarmColor : 0)
  )
}

function layerCost(base: Traits, middle: Traits): number {
  const collar = base.type === 'shirt' || base.type === 'polo'
  if (middle.type === 'sweatshirt' || middle.type === 'zip-sweatshirt') {
    if (collar) return LOST_POINTS.collarUnderSweatshirt
    return middle.type === 'zip-sweatshirt' && (base.hasGraphic || base.patterns > 0)
      ? LOST_POINTS.visibleGraphicUnderZip
      : 0
  }
  if (middle.neckline === 'buttoned' && collar) return LOST_POINTS.collarUnderButtonNeck
  if (middle.neckline === 'v-neck' && !collar) return LOST_POINTS.teeUnderVNeck
  if (middle.neckline === 'crew' && base.type === 'polo' && base.warmth === 'light')
    return LOST_POINTS.poloUnderCrewNeck
  return 0
}

/** Check the visible neckline indoors, even if a contrasting coat goes over it. */
function necklineCost(base: Traits, middle: Traits): number {
  if (middle.type === 'none') return 0
  const collar = base.type === 'shirt' || base.type === 'polo'
  const close = Math.abs(base.lightness - middle.lightness) < SAME_LIGHTNESS
  const dark = base.lightness <= DARK_UP_TO && middle.lightness <= DARK_UP_TO

  if (middle.type === 'blazer') {
    if (!close || (!dark && base.color !== middle.color)) return 0
    return dark ? LOST_POINTS.lowContrastUnderBlazer : LOST_POINTS.lowContrastCollar
  }
  if (!collar) return 0
  if (base.lightness < DARK_COLLAR_BELOW && base.lightness < middle.lightness + SAME_LIGHTNESS) {
    return LOST_POINTS.darkCollar
  }
  return close && base.color === middle.color ? LOST_POINTS.lowContrastCollar : 0
}

/** Blue jeans go with warm colors, and so do sneakers with a single layer. */
function hasLoneWarmColor({ base, middle, bottom, footwear }: InsidePieces): boolean {
  if (base.warmColors + middle.warmColors + bottom.warmColors !== 1) return false
  if (footwear.warmColors > 0) return false
  if (bottom.denim > 0 && bottom.color !== 'black') return false

  return middle.type !== 'none' || footwear.type !== 'sneakers'
}

function lostWithOuter(
  { pieces: { base, middle, bottom, footwear }, hasLoneWarmColor: isLone }: Inside,
  outer: Traits,
  { isWet, hasColdFeet, frost }: Demands,
): number {
  const isBlazer = middle.type === 'blazer'
  const isThin = footwear.type === 'sneakers' && footwear.warmth === 'light'
  const slim =
    outer.layerRoom === 'slim' || (outer.layerRoom === undefined && outer.fitsOverBlazer === false)
  const bulky = middle.bulk === 'bulky' || (base.type === 'turtleneck' && base.bulk === 'bulky')

  return (
    (slim && bulky ? LOST_POINTS.bulkyUnderSlimOuter : 0) +
    (frost && bottom.warmth === 'light' ? LOST_POINTS.thinBottomInFrost : 0) +
    (frost && footwear.type === 'shoes' && footwear.warmth === 'light'
      ? LOST_POINTS.thinShoesInFrost
      : 0) +
    (isBlazer && outer.type === 'vest' ? LOST_POINTS.blazerUnderVest : 0) +
    (isBlazer && outer.type === 'jacket' && outer.fitsOverBlazer === undefined
      ? LOST_POINTS.blazerUnderJacket
      : 0) +
    (isLone && outer.warmColors === 0 ? LOST_POINTS.loneWarmColor : 0) +
    (hasColdFeet && isThin ? LOST_POINTS.coldSneakers : 0) +
    (isWet ? LOST_POINTS.wet[outer.waterproofing] + LOST_POINTS.wet[footwear.waterproofing] : 0)
  )
}

function countBits(bits: number): number {
  let left = bits
  let total = 0
  while (left > 0) {
    left &= left - 1
    total += 1
  }

  return total
}
