import { ACCESSORY_SLOTS, type AccessorySlot } from './item-types.ts'
import type { Item, ItemId } from './item.ts'
import type { Weather } from './outfit-score.ts'
import { baseVisibility, isAccent, strengthOf } from './outfit-traits.ts'
import {
  hasVisiblePattern,
  isStrongPattern,
  isWaterproof,
  piecesOf,
  slotOf,
  type Outfit,
} from './outfit.ts'
import { excludedTogether } from './preferences.ts'
import { cleanIn, lockedIn, preferring, type Situation } from './situation.ts'
import {
  ACCENT,
  ACCESSORY_SHARES,
  AS_GOOD_AS_BEST,
  BELTS_FOR_BOTTOM,
  CAP_FROM,
  FORMALITY_CLASH,
  RECENT_WEIGHTS,
  REPEATED_LOOK,
  ROTATION,
  WARM_COLORS,
  WORN_BELOW,
} from './suggestion-rules.ts'
import { wearByItem, type WearByItem } from './worn.ts'

/** Why an accessory belongs to the day or not, apart from whether there is a clean one. */
export type Need = Readonly<{
  isNeeded: boolean
  because:
    | 'cold'
    | 'mild'
    | 'sun'
    | 'no-sun'
    | 'footwear'
    | 'bottom'
    | 'shorts'
    | 'occasion'
    | 'rain'
    | 'dry'
    | 'waterproof-outer'
}>

export function needFor(slot: AccessorySlot, outfit: Outfit, { weather }: Situation): Need {
  return NEEDS[slot](weather, outfit)
}

const NEEDS: Record<AccessorySlot, (weather: Weather, outfit: Outfit) => Need> = {
  hat: (weather) =>
    !isHatCold(weather) && isCapDay(weather)
      ? { isNeeded: true, because: 'sun' }
      : againstCold('hat', weather),
  scarf: (weather) => againstCold('scarf', weather),
  gloves: (weather) => againstCold('gloves', weather),
  glasses: (weather) => {
    const isNeeded = isSunny(weather)

    return { isNeeded, because: isNeeded ? 'sun' : 'no-sun' }
  },
  belt: (_weather, { bottom, footwear }) => {
    if (bottom.type === 'shorts') return { isNeeded: false, because: 'shorts' }

    return { isNeeded: true, because: footwear.type === 'sneakers' ? 'bottom' : 'footwear' }
  },
  watch: () => ({ isNeeded: true, because: 'occasion' }),
  bag: () => ({ isNeeded: true, because: 'occasion' }),
  umbrella: ({ wet }, { outer }) => {
    if (!wet || wet.kind === 'snow') return { isNeeded: false, because: 'dry' }

    return outer && isWaterproof(outer)
      ? { isNeeded: false, because: 'waterproof-outer' }
      : { isNeeded: true, because: 'rain' }
  },
}

const isSunny = ({ sky, wet }: Weather) => sky === 'sunny' && !wet
const isHatCold = ({ coldest }: Weather) => coldest < WORN_BELOW.hat
const isCapDay = (weather: Weather) => isSunny(weather) && weather.warmest >= CAP_FROM

function againstCold(slot: 'hat' | 'scarf' | 'gloves', { coldest }: Weather): Need {
  const isNeeded = coldest < WORN_BELOW[slot]

  return { isNeeded, because: isNeeded ? 'cold' : 'mild' }
}

/** With leather footwear, a belt has its color. */
export function goesWithFootwear(belt: Item, footwear: Item): boolean {
  return footwear.type === 'sneakers' || belt.primaryColor === footwear.primaryColor
}

type ScarfHistory = Readonly<{
  recentScarves: readonly (ItemId | null)[]
  earlier: readonly { pieces: { outer?: ItemId | undefined }; accessories: readonly ItemId[] }[]
}>

/**
 * Chooses what goes with an outfit, from head to toe. Each one sees the colors of those before it.
 *
 * @param picked Manually chosen replacements, kept until the next suggestion.
 */
export function chooseAccessories(
  outfit: Outfit,
  situation: Situation,
  picked: readonly ItemId[],
  history?: ScarfHistory,
): Item[] {
  const chosen: Item[] = []
  // Recording today's outfit must leave the accessories on the figure unchanged.
  const wear = wearByItem(
    situation.worn.filter(({ daysAgo }) => daysAgo > 0 && daysAgo < ROTATION.days),
  )

  for (const slot of ACCESSORY_SLOTS) {
    if (situation.choices[slot] === 'without') continue
    const options = accessoryOptions(slot, outfit, situation, { chosen, history, wear })
    const locked = lockedIn(slot, situation)
    const canKeep =
      locked &&
      !excludedTogether(
        situation.preferences,
        [...piecesOf(outfit), ...chosen, locked].map((item) => item.id),
      )
    const kept = canKeep ? locked : options.find(({ id }) => picked.includes(id))
    const isWorn = situation.choices[slot] === 'wear' || needFor(slot, outfit, situation).isNeeded
    const item = kept ?? (isWorn ? firstFor(slot, options, outfit) : undefined)
    if (item) chosen.push(item)
  }

  return chosen
}

/** A plain scarf goes first with a patterned outer layer. */
function firstFor(slot: AccessorySlot, options: readonly Item[], { outer }: Outfit) {
  const isPlainBetter = slot === 'scarf' && outer !== undefined && hasVisiblePattern(outer)
  const plain = isPlainBetter ? options.find((item) => !hasVisiblePattern(item)) : undefined

  return plain ?? options[0]
}

type Company = Readonly<{
  /** Accessories that are on already. */
  chosen: readonly Item[]
  history?: ScarfHistory | undefined
  wear?: WearByItem | undefined
}>

/** The accessories that suit an outfit in one slot, best first. */
export function accessoryOptions(
  slot: AccessorySlot,
  outfit: Outfit,
  situation: Situation,
  { chosen, history, wear }: Company,
): Item[] {
  const worn = [...piecesOf(outfit), ...chosen].filter((item) => slotOf(item) !== slot)
  const options = suitableIn(slot, outfit, situation, worn)
  const visible =
    outfit.middle && !baseVisibility(outfit.base, outfit.middle)
      ? worn.filter((item) => item.id !== outfit.base.id)
      : worn

  return bestFirst(
    options.map((item) => {
      const cost = slot === 'scarf' && history ? scarfCost(item, outfit, history) : 0
      return { item, share: shareOf(item, outfit, visible) - cost }
    }),
    outfit,
    wear,
  )
}

/** An explicit request allows a fallback outside the occasion. */
function suitableIn(
  slot: AccessorySlot,
  outfit: Outfit,
  situation: Situation,
  worn: readonly Item[],
): Item[] {
  const isWanted = situation.choices[slot] === 'wear'
  const isForToday = (item: Item) => item.occasions.includes(situation.occasion)
  const clean = cleanIn(slot, situation).filter((item) => isWanted || isForToday(item))
  // Against the cold, anything is better than nothing.
  const isAnyLevelFine = isWanted || needFor(slot, outfit, situation).because === 'cold'
  // A locked accessory stays, so those before it keep their pattern away from it too.
  const locked = ACCESSORY_SLOTS.filter((other) => other !== slot).flatMap(
    (other) => lockedIn(other, situation) ?? [],
  )
  const hasStrongPattern = [...worn, ...locked].some(isStrongPattern)

  const ofTheDay = slot === 'hat' ? hatsFor(clean, situation.weather, isWanted) : clean
  const company = [...worn, ...locked].map((item) => item.id)
  const suitable = ofTheDay
    .filter((item) => !excludedTogether(situation.preferences, [...company, item.id]))
    .filter((item) => slot !== 'belt' || goesWithFootwear(item, outfit.footwear))
    .filter((item) => isAnyLevelFine || formalityApart(item, outfit) < FORMALITY_CLASH)
    .filter((item) => !(isStrongPattern(item) && hasStrongPattern))

  return preferring(suitable, isForToday)
}

/** A requested hat may fall back to a cap and vice versa. */
function hatsFor(hats: readonly Item[], weather: Weather, isWanted: boolean): readonly Item[] {
  const isCold = isHatCold(weather)
  if (!isCold && !isCapDay(weather)) return hats

  const ofTheDay = hats.filter((hat) => isCap(hat) !== isCold)
  const isOtherWelcome = isWanted || (isCold && isCapDay(weather))

  return ofTheDay.length === 0 && isOtherWelcome ? hats : ofTheDay
}

function scarfCost(item: Item, { outer }: Outfit, { recentScarves, earlier }: ScarfHistory) {
  const weight = RECENT_WEIGHTS[recentScarves.indexOf(item.id)] ?? 0
  const samePair =
    outer &&
    earlier
      .slice(-REPEATED_LOOK.window)
      .some(({ pieces, accessories }) => pieces.outer === outer.id && accessories.includes(item.id))
  return weight * ACCESSORY_SHARES.repeatedScarf + (samePair ? REPEATED_LOOK.scarfAndOuter : 0)
}

type Rated = Readonly<{ item: Item; share: number }>

/** Those that are as good as the best one take turns: each outfit has its own order of them. */
function bestFirst(options: readonly Rated[], outfit: Outfit, wear?: WearByItem): Item[] {
  const best = Math.max(...options.map(({ share }) => share))
  const isAsGood = ({ share }: Rated) => best - share <= AS_GOOD_AS_BEST + ROUNDING_ERROR
  const turns = options
    .filter(isAsGood)
    .map(({ item }) => {
      const days = wear?.get(item.id)?.recent ?? 0
      const delay = 1 + Math.min(1, days / ROTATION.fullAfter)
      return { item, turn: turnOf(item, outfit) * delay }
    })
    .toSorted((one, other) => one.turn - other.turn)
  const others = options
    .filter((option) => !isAsGood(option))
    .toSorted((one, other) => other.share - one.share)

  return [...turns, ...others].map(({ item }) => item)
}

/** Shares are sums of fractions, so two that differ by exactly 0.1 can come out a hair further apart. */
const ROUNDING_ERROR = 1e-9

/** Looks random and is always the same for the same clothes (FNV-1a), so nothing changes on its own. */
function turnOf(item: Item, outfit: Outfit): number {
  let hash = 0x81_1c_9d_c5
  for (const character of [item, ...piecesOf(outfit)].map(({ id }) => id).join()) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01_00_01_93)
  }

  return hash >>> 0
}

function shareOf(item: Item, outfit: Outfit, worn: readonly Item[]): number {
  const formality = ACCESSORY_SHARES.formality * (formalityApart(item, outfit) <= 1 ? 1 : 0.5)
  if (item.type === 'belt') {
    // Footwear other than sneakers has left only belts in its own color, so there this changes nothing.
    return (
      formality + Number(BELTS_FOR_BOTTOM[outfit.bottom.primaryColor].includes(item.primaryColor))
    )
  }

  const belt = worn.find(({ type }) => type === 'belt')
  const isWarmLikeOutfit = item.type === 'scarf' && hasWarmColor(item) && worn.some(hasWarmColor)
  const isLikeBelt = item.type === 'watch' && belt?.primaryColor === item.primaryColor

  return (
    formality +
    ACCESSORY_SHARES.color * accentShare(item, worn) -
    scarfCrowding(item, outfit) +
    (isLikeBelt ? ACCESSORY_SHARES.watchLikeBelt : 0) +
    (isWarmLikeOutfit ? ACCESSORY_SHARES.warmScarf : 0)
  )
}

function scarfCrowding(item: Item, { middle, outer, base }: Outfit) {
  if (item.type !== 'scarf') return 0
  const highNeck =
    base.type === 'turtleneck' || middle?.type === 'half-zip' || middle?.type === 'zip-sweatshirt'
  const hooded =
    (middle && 'hood' in middle && middle.hood === 'hooded') ||
    (outer && 'hood' in outer && outer.hood === 'hooded')
  const busy = hasVisiblePattern(item) && (highNeck || isAccent(middle ?? base))
  const bulky = 'warmth' in item && item.warmth === 'warm' && (hooded || highNeck)
  return busy || bulky ? ACCESSORY_SHARES.busyScarf : 0
}

function addsColor(item: Item) {
  return item.colorRole ? item.colorRole === 'accent' : strengthOf(item) !== 'neutral'
}

function accentShare(item: Item, worn: readonly Item[]): number {
  const accents = new Set(
    worn
      .filter((one) => one.type !== 'belt')
      .filter(addsColor)
      .map((one) => one.primaryColor),
  )
  if (!addsColor(item) || accents.has(item.primaryColor)) return ACCENT.none
  if (accents.size === 0) return ACCENT.first

  return accents.size === 1 ? ACCENT.second : ACCENT.more
}

const hasWarmColor = ({ primaryColor }: Item) => WARM_COLORS.has(primaryColor)

const isCap = (item: Item) => 'warmth' in item && item.warmth === 'light'

/** From the piece of the outfit that is furthest away. */
function formalityApart({ formality }: Item, outfit: Outfit): number {
  return Math.max(...piecesOf(outfit).map((piece) => Math.abs(piece.formality - formality)))
}
