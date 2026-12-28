import { ACCESSORY_SLOTS, type AccessorySlot } from './item-types.ts'
import type { Color, Item, ItemId } from './item.ts'
import type { Weather } from './outfit-score.ts'
import { isStrongPattern, isWaterproof, piecesOf, slotOf, type Outfit } from './outfit.ts'
import { cleanIn, preferring, type Situation } from './situation.ts'
import {
  ACCENT,
  ACCESSORY_SHARES,
  CAP_FROM,
  FORMALITY_CLASH,
  LOOKS,
  WORN_BELOW,
} from './suggestion-rules.ts'

/** Why an accessory belongs to the day or not, apart from whether there is a clean one. */
export type Need = Readonly<{
  isNeeded: boolean
  because:
    | 'cold'
    | 'mild'
    | 'sun'
    | 'no-sun'
    | 'footwear'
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
  belt: (_weather, { bottom }) => {
    const isNeeded = bottom.type !== 'shorts'

    return { isNeeded, because: isNeeded ? 'footwear' : 'shorts' }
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

/**
 * Chooses what goes with an outfit, from head to toe. Each one sees the colors of those before it.
 *
 * @param picked Items that the owner put in place of others. They stay until the next suggestion.
 */
export function chooseAccessories(
  outfit: Outfit,
  situation: Situation,
  picked: readonly ItemId[],
): Item[] {
  const preferred = new Set([...situation.locked, ...picked])
  const chosen: Item[] = []

  for (const slot of ACCESSORY_SLOTS) {
    const choice = situation.choices[slot]
    const options = accessoryOptions(slot, outfit, situation, chosen)
    const item = options.find(({ id }) => preferred.has(id)) ?? options[0]
    if (!item || choice === 'without') continue

    const isWorn = choice === 'wear' || situation.locked.includes(item.id)
    if (isWorn || needFor(slot, outfit, situation).isNeeded) chosen.push(item)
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

  return options
    .map((item) => ({ item, share: shareOf(item, outfit, worn) }))
    .toSorted((one, other) => other.share - one.share)
    .map(({ item }) => item)
}

function shareOf(item: Item, outfit: Outfit, worn: readonly Item[]): number {
  const belt = worn.find(({ type }) => type === 'belt')
  const isLikeBelt = item.type === 'watch' && belt?.primaryColor === item.primaryColor

  return (
    ACCESSORY_SHARES.formality * (formalityApart(item, outfit) <= 1 ? 1 : 0.5) +
    ACCESSORY_SHARES.color * colorShare(item, worn) +
    (isLikeBelt ? ACCESSORY_SHARES.watchLikeBelt : 0)
  )
}

function colorShare({ primaryColor }: Item, worn: readonly Item[]): number {
  const accents = new Set(worn.map((item) => item.primaryColor).filter(isAccent))
  if (!isAccent(primaryColor) || accents.has(primaryColor)) return ACCENT.none
  if (accents.size === 0) return ACCENT.first

  return accents.size === 1 ? ACCENT.second : ACCENT.more
}

const isAccent = (color: Color) => LOOKS[color].strength !== 'neutral'
const isCap = (item: Item) => 'warmth' in item && item.warmth === 'light'

/** From the piece of the outfit that is furthest away. */
function formalityApart({ formality }: Item, outfit: Outfit): number {
  return Math.max(...piecesOf(outfit).map((piece) => Math.abs(piece.formality - formality)))
}
