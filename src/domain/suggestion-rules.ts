import type { AccessorySlot, MainSlot, MainType } from './item-types.ts'
import type { Color, Occasion, WARMTHS, WATERPROOFINGS } from './item.ts'

/*
 * These weights and thresholds are proposals until tested with real clothes.
 * See docs/product/suggestions.md for how they work together.
 */

/** The most points that each part can bring. Together they are 100. */
export const POINTS = { warmth: 35, colors: 25, formality: 25, freshness: 15 } as const

/** Points that a whole outfit loses. */
export const LOST_POINTS = {
  /** A blazer goes under a jacket or a coat. */
  blazerUnderVest: 15,
  competingAccents: 6,
  vividUnderBlazer: 4,
  fadedWithTailoring: 6,
  doubleHood: 8,
  busyCollar: 4,
  flatLayers: 3,
  flatOutside: 3,
  poloUnderCrewForWork: 3,
  collarUnderSportHalfZip: 4,
  /** Only while we don't know whether the jacket fits over a blazer. */
  blazerUnderJacket: 8,
  sportswearAtWork: 6,
  plainZipAtWork: 1,
  collarUnderSweatshirt: 10,
  collarUnderButtonNeck: 11,
  visibleGraphicUnderZip: 3,
  poloUnderCrewNeck: 3,
  teeUnderVNeck: 3,
  lightPoloUnderHalfZip: 9,
  bulkyUnderSlimOuter: 11,
  casualRollNeckUnderBlazer: 12,
  thinBottomInFrost: 12,
  thinShoesInFrost: 8,
  poloUnderHalfZip: 4,
  lowContrastUnderBlazer: 5,
  lowContrastCollar: 3,
  /** Text or a picture on the front of the base. */
  graphicUnderBlazer: 20,
  /** A bulky roll neck needs space, even under a blazer. */
  turtleneckUnderMiddle: 40,
  /** A half-zip for work or going out looks better over a shirt. */
  halfZipWithoutCollar: 5,
  /** The collar of a dark shirt or polo does not stand out from the sweater over it. */
  darkCollar: 8,
  /** One brown, beige, olive or taupe piece that nothing else picks up. */
  loneWarmColor: 9,
  brownFootwearWithBlack: 10,
  /** Sneakers are casual enough for it. */
  blackFootwearWithWarmColor: 6,
  /** Thin sneakers, when the coldest hour is below `COLD_FEET_BELOW`. */
  coldSneakers: 14,
  /** In rain or snow, for the outer layer and for the footwear. No outer layer counts as `none`. */
  wet: { none: 5, partial: 2.5, full: 0 } satisfies Record<(typeof WATERPROOFINGS)[number], number>,
} as const

/** An outfit is chosen at random among those that have at most this much less than the best one. */
export const CLOSE_TO_BEST = 10
/** So many points less make an outfit about three times less likely. */
export const LESS_LIKELY_AFTER = 4
/** Below this, the outfit comes with a word that it is not ideal. */
export const GOOD_FROM = 60

/** "Again" changes at least this many pieces, as long as more than two are free to change. */
export const NEW_PIECES = 2

/** Only the draw changes. A repeat never makes a good outfit bad. */
export const REPEAT_COST = {
  middle: 8,
  outer: 6,
  bottom: 5,
  footwear: 6,
  base: 5,
} as const satisfies Record<MainSlot, number>
export const RECENT_WEIGHTS = [1, 0.5, 0.25] as const
/** Extra cost in the draw when the same shoes came up twice in a row. */
export const REPEATED_FOOTWEAR_COST = 8
/** Recent looks with the same visible pieces matter even when a hidden layer changes. */
export const REPEATED_LOOK = {
  window: 5,
  bottomAndShoes: 4,
  indoors: 5,
  outdoors: 5,
  indoorPalette: 4,
  outdoorPalette: 4,
  similarTones: 1.5,
  scarfAndOuter: 0.35,
} as const

/** Only the draw among good, comfortable outfits changes. */
export const PREFERENCE = { favorite: 3, familiarPair: 1, days: 90, together: 2 } as const
export const ROTATION = { days: 30, maxCost: 3, fullAfter: 10 } as const
/** Only among close, comfortable choices. A piece with few good combinations still gets a turn. */
export const BALANCE = { within: 3, outer: 2.5, footwear: 2, middle: 1.5, total: 4 } as const

/** For how many days an item rests after it was worn, until it counts as fresh again. */
export const REST_DAYS = {
  base: 7,
  middle: 4,
  bottom: 3,
  outer: 1,
  footwear: 1,
} as const satisfies Record<MainSlot, number>
/** The share of freshness that is left on the day it was worn. It grows to 1 while the item rests. */
export const LEAST_FRESH = 0.1
/** An outfit worn this many days ago or less comes again only when there is nothing else. */
export const NO_REPEAT_DAYS = 1

/** Items that differ in formality by this much do not go together. One less costs half of the points. */
export const FORMALITY_CLASH = 3
export const FORMALITY_TARGET = {
  work: { min: 3, max: 4 },
  date: { min: 3, max: 4 },
  relax: { min: 2, max: 3 },
} as const satisfies Record<Occasion, { min: number; max: number }>
export const POINTS_PER_FORMALITY_LEVEL = 12
/** How much of formality comes from what stays on after taking off the coat. */
export const INDOOR_SHARE = { work: 0.8, date: 0.6, relax: 0 } satisfies Record<Occasion, number>

/** Style only separates close outfits. */
export const STYLE_COST = {
  work: { tee: 4, poloOrRollNeck: 2, casualBottom: 2, sneakers: 1, denim: 1, officeColor: 1 },
  date: { sportswear: 3, officeTop: 3, plainTop: 1, noAccent: 1, otherFootwear: 1 },
  relax: { blazer: 2, shirt: 1, trousers: 1, otherFootwear: 1, coat: 1 },
} as const
/** A blazer makes the less formal base under it and outer layer over it count as this much more formal. */
export const BLAZER_LIFTS = 1

type Clo = Record<(typeof WARMTHS)[number], number>

/** Warmth in clo, the unit for insulation of clothing. */
export const CLO = {
  't-shirt': { light: 0.08, medium: 0.17, warm: 0.25 },
  'long-sleeve': { light: 0.13, medium: 0.2, warm: 0.28 },
  polo: { light: 0.1, medium: 0.18, warm: 0.27 },
  shirt: { light: 0.19, medium: 0.25, warm: 0.34 },
  turtleneck: { light: 0.25, medium: 0.34, warm: 0.45 },
  sweatshirt: { light: 0.28, medium: 0.34, warm: 0.45 },
  'zip-sweatshirt': { light: 0.28, medium: 0.34, warm: 0.45 },
  sweater: { light: 0.25, medium: 0.36, warm: 0.45 },
  'half-zip': { light: 0.25, medium: 0.36, warm: 0.45 },
  blazer: { light: 0.25, medium: 0.33, warm: 0.4 },
  trousers: { light: 0.15, medium: 0.24, warm: 0.35 },
  jeans: { light: 0.2, medium: 0.24, warm: 0.35 },
  shorts: { light: 0.06, medium: 0.08, warm: 0.11 },
  vest: { light: 0.13, medium: 0.22, warm: 0.3 },
  jacket: { light: 0.3, medium: 0.6, warm: 1.05 },
  coat: { light: 0.5, medium: 0.8, warm: 1 },
  sneakers: { light: 0.02, medium: 0.04, warm: 0.06 },
  shoes: { light: 0.02, medium: 0.04, warm: 0.06 },
  boots: { light: 0.08, medium: 0.1, warm: 0.15 },
} as const satisfies Record<MainType, Clo>

export const UNDERWEAR_CLO = 0.06

/** What a light walk needs at this apparent temperature. */
export function neededClo(temperature: number): number {
  return Math.min(2.2, Math.max(0.25, (33 - temperature) / 13.5 - 0.5))
}

export const FROST_BELOW = 1
/** Do not count extra insulation on the legs and feet toward an underdressed torso. */
export const WINTER_LOWER_CLO = { bottom: CLO.trousers.medium, footwear: CLO.boots.medium } as const

/** Below this in the coldest hour, thin sneakers are too cold. */
export const COLD_FEET_BELOW = 5

/** How far from the needed clo the points start to go, and where none are left. */
export const TOO_COLD = { from: 0.3, to: 0.8 } as const
export const TOO_WARM = { from: 0.25, to: 1.05 } as const
/** The same for the warmest hour, without the outer layer. More than `most` is out of the question. */
export const TOO_WARM_WITHOUT_OUTER = { from: 0.3, to: 1.1, most: 0.7 } as const
/** How much the warmest hour counts for an outfit that has no outer layer to take off. */
export const WARMEST_HOUR_WITHOUT_OUTER = 0.5

/** Bare legs need at least this in the coldest hour, however warm the rest is. */
export const SHORTS_FROM = 18
/** From this on, boots are too warm. */
export const BOOTS_BELOW = 20
/** From this on in the coldest hour, nothing goes over the base. In rain, an outer layer still can. */
export const LAYERS_BELOW = 18
/** From this on in the coldest hour, long sleeves without a collar and warm tops stay at home. */
export const WARM_BASES_BELOW = 18
/** The same for turtlenecks, in the warmest hour. */
export const TURTLENECKS_BELOW = 20

export const SHADE_LIGHTNESS = { dark: 22, medium: 52, light: 82 } as const
export const BASE_VISIBILITY = { closed: 0, collar: 0.35, zip: 0.7, open: 1 } as const
type Look = {
  /** From 0 for black to 100 for white. */
  lightness: number
  /** Neutral colors go with everything. One bright or two muted colors are enough for an outfit. */
  strength: 'neutral' | 'muted' | 'bright'
}

export const LOOKS = {
  black: { lightness: 10, strength: 'neutral' },
  white: { lightness: 97, strength: 'neutral' },
  gray: { lightness: 60, strength: 'neutral' },
  'dark-gray': { lightness: 30, strength: 'neutral' },
  navy: { lightness: 20, strength: 'neutral' },
  blue: { lightness: 45, strength: 'bright' },
  'light-blue': { lightness: 80, strength: 'muted' },
  green: { lightness: 45, strength: 'bright' },
  olive: { lightness: 45, strength: 'muted' },
  brown: { lightness: 35, strength: 'neutral' },
  beige: { lightness: 80, strength: 'neutral' },
  burgundy: { lightness: 25, strength: 'muted' },
  red: { lightness: 45, strength: 'bright' },
  yellow: { lightness: 85, strength: 'bright' },
  teal: { lightness: 38, strength: 'muted' },
  'light-green': { lightness: 80, strength: 'muted' },
  taupe: { lightness: 52, strength: 'neutral' },
  pink: { lightness: 75, strength: 'muted' },
} as const satisfies Record<Color, Look>

/** They look best when another piece has one of them too. */
export const WARM_COLORS: ReadonlySet<Color> = new Set(['brown', 'beige', 'olive', 'taupe'])

/** Shares of the points for colors, each lost for one reason. */
export const LOST_COLOR = {
  secondBright: 0.5,
  /** For the third color that is not neutral, and for each one after it. */
  thirdColor: 0.25,
  secondPattern: 0.3,
  onlyNeutral: 0.1,
  topLikeBottom: 0.3,
  /** Dark on dark is worn on purpose. */
  darkTopLikeBottom: 0.1,
  denimOnDenim: 0.3,
} as const

/** A top and bottom closer in lightness than this look like one piece. */
export const SAME_LIGHTNESS = 12
/** Black, navy, burgundy, dark gray and brown. */
export const DARK_UP_TO = 35
/** A collar is lost under a sweater when it is darker than this, unless the sweater is `SAME_LIGHTNESS` darker still. */
export const DARK_COLLAR_BELOW = 55

/** The apparent temperature in the coldest hour, below which an accessory is worn. */
export const WORN_BELOW = { hat: 4, scarf: 8, gloves: 2 } as const satisfies Partial<
  Record<AccessorySlot, number>
>
/** A hat with light warmth is a cap. It is for the sun, when the warmest hour has at least this. */
export const CAP_FROM = 15

/** What counts when several accessories of one kind would do. */
export const ACCESSORY_SHARES = {
  formality: 0.5,
  color: 0.5,
  watchLikeBelt: 0.2,
  warmScarf: 0.15,
  busyScarf: 0.35,
  repeatedScarf: 0.2,
} as const
/** How well the color of an accessory suits an outfit. One accent is welcome, and a third one is not. */
export const ACCENT = { first: 1, second: 0.5, more: 0, none: 0.8 } as const
/** Accessories that are behind the best one by this much or less are as good as it, and take turns. */
export const AS_GOOD_AS_BEST = 0.1

/** With sneakers, a belt goes with the color of the trousers. Leather footwear has the belt in its own color. */
export const BELTS_FOR_BOTTOM: Readonly<Record<Color, readonly Color[]>> = {
  blue: ['blue', 'navy'],
  'light-blue': ['blue', 'navy'],
  navy: ['blue', 'navy'],
  teal: ['blue', 'navy'],
  brown: ['brown'],
  beige: ['brown'],
  taupe: ['brown'],
  olive: ['brown'],
  green: ['brown'],
  'light-green': ['brown'],
  white: ['brown'],
  burgundy: ['brown'],
  yellow: ['brown'],
  pink: ['brown'],
  black: ['black'],
  gray: ['black'],
  'dark-gray': ['black'],
  red: ['black'],
}

/** What Suit up dresses for while there is no forecast: dry, and neither warm nor cold. */
export const ASSUMED_TEMPERATURE = 15
