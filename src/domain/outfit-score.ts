import type { Outlook } from './forecast.ts'
import type { ItemType, MainSlot } from './item-types.ts'
import { COLORS, type Item } from './item.ts'
import { isStrongPattern, isWaterproof, type Outfit } from './outfit.ts'
import {
  CLO,
  FORMALITY_CLASH,
  LOOKS,
  LOST_COLOR,
  LOST_POINTS,
  neededClo,
  POINTS,
  SAME_LIGHTNESS,
  TOO_COLD,
  TOO_WARM,
  TOO_WARM_WITHOUT_OUTER,
  UNDERWEAR_CLO,
} from './suggestion-rules.ts'

export type Weather = Pick<Outlook, 'coldest' | 'warmest' | 'sky' | 'wet'>

/** Points from 0 to 100, or why the outfit is out of the question. */
export type Verdict = number | 'clash' | 'too-cold' | 'too-warm'

export function rateOutfit(outfit: Outfit, weather: Weather): Verdict {
  return rate(traitsOfOutfit(outfit), demandsOf(weather))
}

const traitsOfOutfit = ({ base, middle, outer, bottom, footwear }: Outfit): OutfitTraits => ({
  base: traitsOf(base),
  middle: middle ? traitsOf(middle) : NO_LAYER,
  outer: outer ? traitsOf(outer) : NO_LAYER,
  bottom: traitsOf(bottom),
  footwear: traitsOf(footwear),
})

/** What counts about one item, worked out once, because a wardrobe has millions of combinations. */
export type Traits = Readonly<{
  type: ItemType | 'none'
  clo: number
  mostFormal: number
  leastFormal: number
  lightness: number
  isPatterned: boolean
  isStrongPattern: boolean
  isDenim: boolean
  isWaterproof: boolean
  /** One bit for its color, when that is not neutral, so that a repeated color counts once. */
  bright: number
  muted: number
}>

/** Changes nothing about the rest of an outfit. */
export const NO_LAYER: Traits = {
  type: 'none',
  clo: 0,
  mostFormal: 0,
  leastFormal: Infinity,
  lightness: 0,
  isPatterned: false,
  isStrongPattern: false,
  isDenim: false,
  isWaterproof: false,
  bright: 0,
  muted: 0,
}

export function traitsOf(item: Item): Traits {
  const { type, formality, pattern, primaryColor: color } = item
  const isDenim = type === 'jeans' || item.material === 'denim'
  // Blue is the color that denim is expected to have, so it does not stand out.
  const isPlainDenim = isDenim && (color === 'blue' || color === 'light-blue')
  const { lightness, strength } = LOOKS[color]
  const bit = isPlainDenim ? 0 : 1 << COLORS.indexOf(color)

  return {
    type,
    clo: cloOf(item),
    mostFormal: formality,
    leastFormal: formality,
    lightness,
    isPatterned: pattern !== 'solid',
    isStrongPattern: isStrongPattern(item),
    isDenim,
    isWaterproof: isWaterproof(item),
    bright: strength === 'bright' ? bit : 0,
    muted: strength === 'muted' ? bit : 0,
  }
}

/** The accessories have warmth too, but they are chosen by the temperature alone. */
function cloOf(item: Item): number {
  return 'warmth' in item && hasClo(item.type) ? CLO[item.type][item.warmth] : 0
}

const hasClo = (type: ItemType): type is keyof typeof CLO => Object.hasOwn(CLO, type)

/** What the weather asks of an outfit. */
export type Demands = Readonly<{ clo: number; cloWithoutOuter: number; isWet: boolean }>

export function demandsOf({ coldest, warmest, wet }: Weather): Demands {
  return { clo: neededClo(coldest), cloWithoutOuter: neededClo(warmest), isWet: wet !== undefined }
}

export type OutfitTraits = Readonly<Record<MainSlot, Traits>>

export function rate(pieces: OutfitTraits, demands: Demands): Verdict {
  if (isClash(pieces)) return 'clash'

  const warmth = warmthShare(pieces, demands)
  if (typeof warmth !== 'number') return warmth

  return (
    POINTS.warmth * warmth +
    POINTS.colors * colorShare(pieces) +
    POINTS.formality * (formalityApart(pieces) < FORMALITY_CLASH - 1 ? 1 : 0.5) +
    // Nothing knows yet when an item was worn, so all of them count as fresh.
    POINTS.freshness -
    lostPoints(pieces, demands)
  )
}

/** More pieces never make up for it, so whoever tries combinations can stop early. */
export function isClash(pieces: OutfitTraits): boolean {
  return formalityApart(pieces) >= FORMALITY_CLASH || count(pieces, 'isStrongPattern') > 1
}

function formalityApart({ base, middle, outer, bottom, footwear }: OutfitTraits): number {
  const most = Math.max(
    base.mostFormal,
    middle.mostFormal,
    outer.mostFormal,
    bottom.mostFormal,
    footwear.mostFormal,
  )
  const least = Math.min(
    base.leastFormal,
    middle.leastFormal,
    outer.leastFormal,
    bottom.leastFormal,
    footwear.leastFormal,
  )

  return most - least
}

function warmthShare(pieces: OutfitTraits, demands: Demands): number | 'too-cold' | 'too-warm' {
  const inside = cloInside(pieces)
  const over = inside + pieces.outer.clo - demands.clo
  const overWithoutOuter = inside - demands.cloWithoutOuter

  if (-over > TOO_COLD.to) return 'too-cold'
  if (overWithoutOuter > TOO_WARM_WITHOUT_OUTER.most) return 'too-warm'

  const share = over < 0 ? shareLeft(-over, TOO_COLD) : shareLeft(over, TOO_WARM)
  // Whoever wears an outer layer can take it off in the warmest hour.
  return pieces.outer.type === 'none'
    ? share
    : share * shareLeft(overWithoutOuter, TOO_WARM_WITHOUT_OUTER)
}

/** Warmth without the outer layer. */
const cloInside = ({ base, middle, bottom, footwear }: OutfitTraits) =>
  UNDERWEAR_CLO + base.clo + middle.clo + bottom.clo + footwear.clo

/** How an outfit that is good enough will feel: a little cold, a little warm, or just right. */
export function feelOf(outfit: Outfit, weather: Weather): 'cold' | 'right' | 'warm' {
  const pieces = traitsOfOutfit(outfit)
  const demands = demandsOf(weather)
  const inside = cloInside(pieces)

  if (demands.clo - inside - pieces.outer.clo > TOO_COLD.from) return 'cold'
  // Whoever wears an outer layer can take it off in the warmest hour.
  return inside - demands.cloWithoutOuter > TOO_WARM_WITHOUT_OUTER.from ? 'warm' : 'right'
}

/** All of it up to `from`, and nothing from `to` on. */
function shareLeft(distance: number, { from, to }: { from: number; to: number }): number {
  return Math.min(1, Math.max(0, (to - distance) / (to - from)))
}

function colorShare(pieces: OutfitTraits): number {
  const { base, middle, outer, bottom, footwear } = pieces
  const bright = countBits(
    base.bright | middle.bright | outer.bright | bottom.bright | footwear.bright,
  )
  const colorful =
    bright + countBits(base.muted | middle.muted | outer.muted | bottom.muted | footwear.muted)
  const top = middle.type === 'none' ? base : middle

  const share =
    1 -
    LOST_COLOR.secondBright * Math.max(0, bright - 1) -
    LOST_COLOR.thirdColor * Math.max(0, colorful - 2) -
    LOST_COLOR.secondPattern * Math.max(0, count(pieces, 'isPatterned') - 1) -
    (colorful === 0 ? LOST_COLOR.onlyNeutral : 0) -
    (Math.abs(top.lightness - bottom.lightness) < SAME_LIGHTNESS ? LOST_COLOR.topLikeBottom : 0) -
    (count(pieces, 'isDenim') > 1 ? LOST_COLOR.denimOnDenim : 0)

  return Math.max(0, share)
}

function lostPoints({ base, middle, outer, footwear }: OutfitTraits, { isWet }: Demands): number {
  return (
    (middle.type === 'blazer' && outer.type === 'jacket' ? LOST_POINTS.blazerUnderJacket : 0) +
    (middle.type === 'half-zip' && base.type !== 'shirt' ? LOST_POINTS.halfZipOverTShirt : 0) +
    (isWet && !outer.isWaterproof ? LOST_POINTS.notWaterproof : 0) +
    (isWet && !footwear.isWaterproof ? LOST_POINTS.notWaterproof : 0)
  )
}

function count(
  { base, middle, outer, bottom, footwear }: OutfitTraits,
  trait: 'isPatterned' | 'isStrongPattern' | 'isDenim',
): number {
  return (
    Number(base[trait]) +
    Number(middle[trait]) +
    Number(outer[trait]) +
    Number(bottom[trait]) +
    Number(footwear[trait])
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
