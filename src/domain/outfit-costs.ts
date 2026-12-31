import type { Occasion } from './item.ts'
import type { Demands, Inside } from './outfit-score.ts'
import {
  baseVisibility,
  areBothDark,
  isAlikeInLightness,
  type InsidePieces,
  type Traits,
} from './outfit-traits.ts'
import { DARK_COLLAR_BELOW, LOST_POINTS, SAME_LIGHTNESS, STYLE_COST } from './suggestion-rules.ts'

const isTee = ({ type }: Traits) => type === 't-shirt' || type === 'long-sleeve'
const hasCollar = ({ type }: Traits) => type === 'shirt' || type === 'polo'
const isSweatshirt = ({ type }: Traits) => type === 'sweatshirt' || type === 'zip-sweatshirt'
const isLightPolo = ({ type, warmth }: Traits) => type === 'polo' && warmth === 'light'

/** Points that are lost whatever goes over these pieces, whatever the weather and the occasion are. */
export function lostInside({ base, middle, bottom, footwear }: InsidePieces): number {
  return (
    (middle.type === 'blazer' && base.hasGraphic ? LOST_POINTS.graphicUnderBlazer : 0) +
    visibleTopCost(base, middle) +
    tailoringCost(middle, bottom) +
    turtleneckCost(base, middle) +
    (isSweatshirt(middle)
      ? underSweatshirtCost(base, middle)
      : underNeckCost(base, middle.neckline)) +
    necklineCost(base, middle) +
    footwearColorCost(bottom, footwear)
  )
}

function visibleTopCost(base: Traits, middle: Traits) {
  if (middle.type === 'none') return 0
  const visible = baseVisibility(base, middle)
  if (!visible) return 0
  const compete = base.accent && middle.accent && base.color !== middle.color
  const vivid =
    middle.type === 'blazer' && base.bright !== 0 && base.accent && base.type !== 'shirt'
  const busy = base.patterns > 0 && (middle.accent || middle.patterns > 0)
  const flat =
    middle.type === 'zip-sweatshirt' &&
    areBothDark(base, middle) &&
    isAlikeInLightness(base, middle)
  return (
    visible *
    Math.max(
      compete ? LOST_POINTS.competingAccents : 0,
      vivid ? LOST_POINTS.vividUnderBlazer : 0,
      busy ? LOST_POINTS.busyCollar : 0,
      flat ? LOST_POINTS.flatLayers : 0,
    )
  )
}

function tailoringCost(middle: Traits, bottom: Traits) {
  if (middle.type !== 'blazer' || middle.blazerStyle === 'soft' || bottom.type !== 'jeans') return 0
  if (bottom.wash === 'faded') return LOST_POINTS.fadedWithTailoring
  return middle.blazerStyle === 'structured' && bottom.wash === 'lightly'
    ? LOST_POINTS.fadedWithTailoring / 2
    : 0
}

function turtleneckCost(base: Traits, middle: Traits): number {
  if (base.type !== 'turtleneck' || middle.type === 'none') return 0
  if (middle.type !== 'blazer') return LOST_POINTS.turtleneckUnderMiddle
  const isCasual = base.mostFormal <= 2 && base.bulk !== 'thin'

  return (
    (base.bulk === 'bulky' ? LOST_POINTS.turtleneckUnderMiddle : 0) +
    (isCasual ? LOST_POINTS.casualRollNeckUnderBlazer : 0)
  )
}

function underSweatshirtCost(base: Traits, sweatshirt: Traits): number {
  if (hasCollar(base)) return LOST_POINTS.collarUnderSweatshirt
  const isBusy = base.hasGraphic || base.patterns > 0

  return sweatshirt.type === 'zip-sweatshirt' && isBusy ? LOST_POINTS.visibleGraphicUnderZip : 0
}

function underNeckCost(base: Traits, neckline: Traits['neckline']): number {
  switch (neckline) {
    case 'buttoned':
      return hasCollar(base) ? LOST_POINTS.collarUnderButtonNeck : 0
    case 'v-neck':
      return hasCollar(base) ? 0 : LOST_POINTS.teeUnderVNeck
    case 'crew':
      return isLightPolo(base) ? LOST_POINTS.poloUnderCrewNeck : 0
    // Only a sweater has one.
    case undefined:
      return 0
    default:
      return neckline satisfies never
  }
}

/** Check the visible neckline indoors, even if a contrasting coat goes over it. */
function necklineCost(base: Traits, middle: Traits): number {
  if (middle.type === 'none') return 0
  if (middle.type === 'blazer') return contrastUnderBlazerCost(base, middle)

  return hasCollar(base) ? collarContrastCost(base, middle) : 0
}

function contrastUnderBlazerCost(base: Traits, blazer: Traits): number {
  if (!isAlikeInLightness(base, blazer)) return 0
  if (areBothDark(base, blazer)) return LOST_POINTS.lowContrastUnderBlazer

  return base.color === blazer.color ? LOST_POINTS.lowContrastCollar : 0
}

function collarContrastCost(base: Traits, middle: Traits): number {
  const isDarkCollar =
    base.lightness < DARK_COLLAR_BELOW && base.lightness < middle.lightness + SAME_LIGHTNESS
  if (isDarkCollar) return LOST_POINTS.darkCollar

  return isAlikeInLightness(base, middle) && base.color === middle.color
    ? LOST_POINTS.lowContrastCollar
    : 0
}

function footwearColorCost(bottom: Traits, footwear: Traits): number {
  if (footwear.color === 'brown') {
    return bottom.color === 'black' ? LOST_POINTS.brownFootwearWithBlack : 0
  }
  const isBlackLeather = footwear.color === 'black' && footwear.type !== 'sneakers'

  return isBlackLeather && bottom.warmColors > 0 ? LOST_POINTS.blackFootwearWithWarmColor : 0
}

export function lostForOccasion({ base, middle }: InsidePieces, occasion: Occasion): number {
  if (middle.type === 'half-zip') return halfZipCost(base, middle, occasion)
  if (occasion === 'work' && middle.neckline === 'crew' && isLightPolo(base))
    return LOST_POINTS.poloUnderCrewForWork
  if (occasion !== 'work' || !isSweatshirt(middle)) return 0

  return middle.zipStyle === 'plain' ? LOST_POINTS.plainZipAtWork : LOST_POINTS.sportswearAtWork
}

function halfZipCost(base: Traits, middle: Traits, occasion: Occasion): number {
  if (isLightPolo(base)) return LOST_POINTS.lightPoloUnderHalfZip
  if (occasion === 'relax' && middle.mostFormal <= 2 && hasCollar(base))
    return LOST_POINTS.collarUnderSportHalfZip
  if (occasion === 'relax') return 0
  if (base.type === 'polo') return LOST_POINTS.poloUnderHalfZip

  return isTee(base) ? LOST_POINTS.halfZipWithoutCollar : 0
}

/** What the outer layer and the weather take away. */
export function lostWithOuter(
  { pieces, hasLoneWarmColor }: Inside,
  outer: Traits,
  demands: Demands,
): number {
  return (
    fitCost(pieces, outer) +
    outsideColorCost(pieces, outer) +
    (hasLoneWarmColor && outer.warmColors === 0 ? LOST_POINTS.loneWarmColor : 0) +
    weatherCost(pieces, outer, demands)
  )
}

function outsideColorCost({ middle, base, bottom }: InsidePieces, outer: Traits) {
  if (outer.type === 'none') return 0
  const top = middle.type === 'none' ? base : middle
  if (outer.accent && bottom.accent && outer.color !== bottom.color)
    return LOST_POINTS.competingAccents
  const contrast =
    middle.type !== 'none' && baseVisibility(base, middle) > 0 && !isAlikeInLightness(base, middle)
  const flat =
    outer.color === top.color &&
    top.color === bottom.color &&
    !contrast &&
    !outer.textured &&
    !top.textured
  return flat ? LOST_POINTS.flatOutside : 0
}

function fitCost({ base, middle }: InsidePieces, outer: Traits): number {
  const isRollNeck = base.type === 'turtleneck'
  const isBulky = middle.bulk === 'bulky' || (isRollNeck && base.bulk === 'bulky')

  return (
    (middle.hooded && outer.hooded ? LOST_POINTS.doubleHood : 0) +
    (isBulky && isSlim(outer) ? LOST_POINTS.bulkyUnderSlimOuter : 0) +
    (middle.type === 'blazer' ? overBlazerCost(outer) : 0)
  )
}

const isSlim = ({ layerRoom, fitsOverBlazer }: Traits) =>
  layerRoom === 'slim' || (layerRoom === undefined && fitsOverBlazer === false)

function overBlazerCost(outer: Traits): number {
  if (outer.type === 'vest') return LOST_POINTS.blazerUnderVest

  return outer.type === 'jacket' && outer.fitsOverBlazer === undefined
    ? LOST_POINTS.blazerUnderJacket
    : 0
}

function weatherCost(
  { bottom, footwear }: InsidePieces,
  outer: Traits,
  { isWet, hasColdFeet, frost }: Demands,
): number {
  const { wet } = LOST_POINTS
  const isThin = footwear.type === 'sneakers' && footwear.warmth === 'light'

  return (
    (frost ? frostCost(bottom, footwear) : 0) +
    (hasColdFeet && isThin ? LOST_POINTS.coldSneakers : 0) +
    (isWet ? wet[outer.waterproofing] + wet[footwear.waterproofing] : 0)
  )
}

function frostCost(bottom: Traits, footwear: Traits): number {
  const areShoesThin = footwear.type === 'shoes' && footwear.warmth === 'light'

  return (
    (bottom.warmth === 'light' ? LOST_POINTS.thinBottomInFrost : 0) +
    (areShoesThin ? LOST_POINTS.thinShoesInFrost : 0)
  )
}

/** Style only separates outfits that are close to each other. */
export const styleCost = {
  work: workCost,
  date: goingOutCost,
  relax: casualCost,
} satisfies Record<Occasion, (pieces: InsidePieces, outer: Traits) => number>

function workCost(pieces: InsidePieces, outer: Traits): number {
  const cost = STYLE_COST.work
  const { bottom, footwear } = pieces
  const areSneakers = footwear.type === 'sneakers'
  const isCasualBottom = bottom.type === 'shorts' || (bottom.type === 'jeans' && areSneakers)

  return (
    workTopCost(pieces, outer) +
    (isCasualBottom
      ? cost.casualBottom
      : bottom.type === 'jeans' &&
          pieces.middle.type === 'blazer' &&
          pieces.middle.blazerStyle !== 'soft'
        ? cost.denim
        : 0) +
    (pieces.base.bright !== 0 && baseVisibility(pieces.base, pieces.middle) > 0
      ? cost.officeColor
      : 0) +
    (areSneakers ? cost.sneakers : 0)
  )
}

function workTopCost({ base, middle }: InsidePieces, outer: Traits): number {
  const cost = STYLE_COST.work
  if (isTee(base)) return cost.tee
  if (base.type === 'polo') return cost.poloOrRollNeck
  const isTailored = middle.type === 'blazer' || outer.type === 'coat'

  return base.type === 'turtleneck' && isTailored ? cost.poloOrRollNeck : 0
}

function goingOutCost({ base, middle, footwear }: InsidePieces): number {
  const cost = STYLE_COST.date
  const top = middle.type === 'none' ? base : middle
  const hasColor = top.muted !== 0 || top.bright !== 0
  const hasAccent =
    top.accent ||
    hasColor ||
    top.patterns > 0 ||
    top.type === 'blazer' ||
    base.type === 'turtleneck'

  return (
    goingOutTopCost(base, middle) +
    (hasAccent ? 0 : cost.noAccent) +
    (footwear.type === 'boots' ? 0 : cost.otherFootwear)
  )
}

function goingOutTopCost(base: Traits, middle: Traits): number {
  const cost = STYLE_COST.date
  if (middle.zipStyle === 'plain') return cost.plainTop
  if (isSweatshirt(middle)) return cost.sportswear
  if (middle.type === 'half-zip' || base.type === 'shirt') return cost.officeTop
  if (middle.type === 'blazer' && isTee(base) && !base.hasGraphic) return 0

  return base.type === 'turtleneck' || base.type === 'polo' ? 0 : cost.plainTop
}

function casualCost({ base, middle, bottom, footwear }: InsidePieces, outer: Traits): number {
  const cost = STYLE_COST.relax

  return (
    casualTopCost(base, middle) +
    (bottom.type === 'trousers' ? cost.trousers : 0) +
    (footwear.type === 'sneakers' ? 0 : cost.otherFootwear) +
    (outer.type === 'coat' ? cost.coat : 0)
  )
}

function casualTopCost(base: Traits, middle: Traits): number {
  const cost = STYLE_COST.relax
  if (middle.type === 'blazer') return cost.blazer

  return middle.type === 'none' && base.type === 'shirt' ? cost.shirt : 0
}
