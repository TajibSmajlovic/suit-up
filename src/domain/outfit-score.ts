import type { Outlook } from './forecast.ts'
import type { Occasion } from './item.ts'
import { lostForOccasion, lostInside, lostWithOuter, styleCost } from './outfit-costs.ts'
import {
  baseVisibility,
  areBothDark,
  isAlikeInLightness,
  traitsOf,
  type InsidePieces,
  type SharedTraits,
  type Traits,
} from './outfit-traits.ts'
import { layersFit, type Outfit } from './outfit.ts'
import {
  BLAZER_LIFTS,
  COLD_FEET_BELOW,
  FORMALITY_CLASH,
  FORMALITY_TARGET,
  FROST_BELOW,
  INDOOR_SHARE,
  LOST_COLOR,
  neededClo,
  POINTS,
  POINTS_PER_FORMALITY_LEVEL,
  TOO_COLD,
  TOO_WARM,
  TOO_WARM_WITHOUT_OUTER,
  UNDERWEAR_CLO,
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
  const visible = baseVisibility(base, middle)
  const under = visible === 0 ? { ...base, bright: 0, muted: 0, warmColors: 0, patterns: 0 } : base
  const upper = together(liftedBy(middle, under), middle)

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
    hasLoneWarmColor: hasLoneWarmColor({ ...pieces, base: under }),
  }
}

/** Counts the casual pieces that dress up together. Clash checks keep their actual levels. */
function smartCasualLift(pieces: InsidePieces, upper: SharedTraits): number {
  const { base, middle, footwear } = pieces
  if (footwear.type === 'sneakers' || footwear.leastFormal < 3) return 0
  if (hasDressedUpJeans(pieces, upper)) return 1
  if (!hasDressedUpZip(pieces, upper)) return 0

  return Number(base.leastFormal === 2) + Number(middle.leastFormal === 2)
}

/** Dark jeans under a blazer or with a shirt. */
function hasDressedUpJeans({ base, middle, bottom }: InsidePieces, upper: SharedTraits): boolean {
  const isDark = bottom.color === 'navy' || bottom.color === 'black'
  const areSmartJeans =
    bottom.type === 'jeans' &&
    bottom.mostFormal === 2 &&
    isDark &&
    isPlain(bottom) &&
    (bottom.wash !== 'faded' || middle.blazerStyle === 'soft')

  return (
    areSmartJeans && upper.leastFormal >= 3 && (middle.type === 'blazer' || base.type === 'shirt')
  )
}

/** A plain zip sweatshirt over a plain t-shirt, with trousers that are not casual. */
function hasDressedUpZip({ base, middle, bottom }: InsidePieces, upper: SharedTraits): boolean {
  const isPlainZip = middle.zipStyle === 'plain' && isPlain(middle)
  const isPlainTee = (base.type === 't-shirt' || base.type === 'long-sleeve') && isPlain(base)

  return (
    isPlainZip &&
    isPlainTee &&
    upper.leastFormal === 2 &&
    bottom.type === 'trousers' &&
    bottom.leastFormal >= 3
  )
}

const isPlain = ({ patterns, hasGraphic }: Traits) => patterns === 0 && !hasGraphic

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
  if (!isAlikeInLightness(top, bottom)) return 0

  return areBothDark(top, bottom) ? LOST_COLOR.darkTopLikeBottom : LOST_COLOR.topLikeBottom
}

/** Blue jeans go with warm colors, and so do sneakers with a single layer. */
function hasLoneWarmColor({ base, middle, bottom, footwear }: InsidePieces): boolean {
  if (base.warmColors + middle.warmColors + bottom.warmColors !== 1) return false
  if (footwear.warmColors > 0) return false
  if (bottom.denim > 0 && bottom.color !== 'black') return false

  return middle.type !== 'none' || footwear.type !== 'sneakers'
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

  // A lock can force a combination whose penalties exceed its score.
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

export function comfortOf(
  inside: Inside,
  outer: Traits,
  demands: Demands,
): 'cold' | 'warm' | 'right' {
  if (feelsCold(inside, outer, demands)) return 'cold'
  return inside.clo - demands.cloWithoutOuter > TOO_WARM_WITHOUT_OUTER.from ? 'warm' : 'right'
}

function feelsCold(inside: Inside, outer: Traits, demands: Demands): boolean {
  const clo = demands.frost ? inside.frostClo : inside.clo
  return demands.clo - clo - outer.clo > TOO_COLD.from
}

/** How an outfit that is good enough will feel: a little cold, a little warm, or just right. */
export function feelOf(outfit: Outfit, weather: Weather): 'cold' | 'right' | 'warm' {
  const demands = demandsOf(weather)
  const inside = insideOfOutfit(outfit)

  return comfortOf(inside, traitsOf(outfit.outer), demands)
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

function countBits(bits: number): number {
  let left = bits
  let total = 0
  while (left > 0) {
    left &= left - 1
    total += 1
  }

  return total
}
