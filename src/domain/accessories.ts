import { ACCESSORY_SLOTS, type AccessorySlot } from './item-types.ts'
import type { Color, Item, ItemId } from './item.ts'
import type { Weather } from './outfit-score.ts'
import {
  hasVisiblePattern,
  isStrongPattern,
  isWaterproof,
  piecesOf,
  slotOf,
  type Outfit,
} from './outfit.ts'
import { cleanIn, lockedIn, preferring, type Situation } from './situation.ts'
import {
  ACCENT,
  ACCESSORY_SHARES,
  AS_GOOD_AS_BEST,
  BELTS_FOR_BOTTOM,
  CAP_FROM,
  FORMALITY_CLASH,
  LOOKS,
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
    isSunny(weather) && weather.warmest >= CAP_FROM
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
 * @param picked Items that the owner put in place of others. They stay until the next suggestion.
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
    const choice = situation.choices[slot]
    const locked = lockedIn(slot, situation)
    const isWorn = locked || choice === 'wear' || needFor(slot, outfit, situation).isNeeded
    if (choice === 'without' || !isWorn) continue

    const options = accessoryOptions(slot, outfit, situation, chosen, history, wear)
    const plainScarf =
      slot === 'scarf' && outfit.outer && hasVisiblePattern(outfit.outer)
        ? options.find((item) => !hasVisiblePattern(item))
        : undefined
    const item = locked ?? options.find(({ id }) => picked.includes(id)) ?? plainScarf ?? options[0]
    if (item) chosen.push(item)
  }

  return chosen
}

/**
 * The accessories that suit an outfit in one slot, best first.
 *
 * @param chosen Accessories that are on already.
 */
export function accessoryOptions(
  slot: AccessorySlot,
  outfit: Outfit,
  situation: Situation,
  chosen: readonly Item[],
  history?: ScarfHistory,
  wear?: WearByItem,
): Item[] {
  const { because } = needFor(slot, outfit, situation)
  const isWanted = situation.choices[slot] === 'wear'
  const worn = [...piecesOf(outfit), ...chosen].filter((item) => slotOf(item) !== slot)
  const suitable = cleanIn(slot, situation).filter(
    (item) =>
      (slot !== 'belt' || goesWithFootwear(item, outfit.footwear)) &&
      (because !== 'cold' || slot !== 'hat' || !isCap(item)) &&
      (because !== 'sun' || slot !== 'hat' || isCap(item)) &&
      // Against the cold, anything is better than nothing.
      (isWanted || because === 'cold' || formalityApart(item, outfit) < FORMALITY_CLASH) &&
      !(isStrongPattern(item) && worn.some(isStrongPattern)),
  )
  const isForToday = (item: Item) => item.occasions.includes(situation.occasion)
  const options = isWanted ? preferring(suitable, isForToday) : suitable.filter(isForToday)

  return bestFirst(
    options.map((item) => {
      const cost = slot === 'scarf' && history ? scarfCost(item, outfit, history) : 0
      return { item, share: shareOf(item, outfit, worn) - cost }
    }),
    outfit,
    wear,
  )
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
    ACCESSORY_SHARES.color * accentShare(item, worn) +
    (isLikeBelt ? ACCESSORY_SHARES.watchLikeBelt : 0) +
    (isWarmLikeOutfit ? ACCESSORY_SHARES.warmScarf : 0)
  )
}

function accentShare({ primaryColor }: Item, worn: readonly Item[]): number {
  const accents = new Set(worn.map((item) => item.primaryColor).filter(isAccent))
  if (!isAccent(primaryColor) || accents.has(primaryColor)) return ACCENT.none
  if (accents.size === 0) return ACCENT.first

  return accents.size === 1 ? ACCENT.second : ACCENT.more
}

const hasWarmColor = ({ primaryColor }: Item) => WARM_COLORS.has(primaryColor)
const isAccent = (color: Color) => LOOKS[color].strength !== 'neutral'
const isCap = (item: Item) => 'warmth' in item && item.warmth === 'light'

/** From the piece of the outfit that is furthest away. */
function formalityApart({ formality }: Item, outfit: Outfit): number {
  return Math.max(...piecesOf(outfit).map((piece) => Math.abs(piece.formality - formality)))
}
