import { needFor } from '@/domain/accessories.ts'
import { isAccessorySlot, type AccessorySlot } from '@/domain/item-types.ts'
import type { Item, Occasion } from '@/domain/item.ts'
import { feelOf, rateOutfit, type Verdict, type Weather } from '@/domain/outfit-score.ts'
import { slotOf, type Outfit } from '@/domain/outfit.ts'
import type { Look, suitUpWith } from '@/domain/plan.ts'
import type { OptionalSlot, Situation } from '@/domain/situation.ts'
import type { Answer } from '@/domain/suggest.ts'
import { GOOD_FROM, LAYERS_BELOW, SHORTS_FROM } from '@/domain/suggestion-rules.ts'
import { copy } from '@/lib/copy.ts'
import { degrees } from '@/lib/degrees.ts'

const { reasons } = copy.choices

/** Why this outfit, or what to know before going out in it. */
export function noteOn({ outfit, situation }: Look, hasForecast: boolean): string {
  const { weather } = situation
  const verdict = rateOutfit(outfit, situation)
  const notes = hasForecast
    ? [
        verdict === 'clash' && copy.outfit.clash,
        typeof verdict === 'number' && verdict < GOOD_FROM && copy.outfit.notIdeal,
        warmthNote(verdict, feelOf(outfit, weather), weather),
        weather.wet && rainNote([outfit.outer, outfit.footwear]),
      ]
    : [copy.outfit.noForecast(degrees(weather.coldest))]

  return notes.filter(Boolean).join(' ')
}

/** The most important part of the note in a few words. */
export function shortNoteOn(
  { outfit, situation }: Look,
  hasForecast: boolean,
): { text: string; isWarning: boolean } {
  const { short } = copy.outfit
  const { weather } = situation
  if (!hasForecast) return { text: short.noForecast(degrees(weather.coldest)), isWarning: false }

  const warning = shortWarningOn(outfit, situation)
  if (warning) return { text: warning, isWarning: true }

  return {
    text: weather.coldest < SHORTS_FROM ? short.warmEnough : short.lightEnough,
    isWarning: false,
  }
}

/** The first thing that is wrong, from the most to the least important. */
function shortWarningOn(outfit: Outfit, situation: Situation): string | undefined {
  const { short } = copy.outfit
  const verdict = rateOutfit(outfit, situation)
  if (typeof verdict === 'string') return short[verdict]

  const feel = feelOf(outfit, situation.weather)
  if (feel !== 'right') return short[feel]

  const wettest = situation.weather.wet && wettestOf([outfit.outer, outfit.footwear])
  if (wettest) return wettest === 'none' ? short.notWaterproof : short.partlyWaterproof

  return verdict < GOOD_FROM ? short.notIdeal : undefined
}

function warmthNote(
  verdict: Verdict,
  feel: ReturnType<typeof feelOf>,
  { coldest, warmest }: Weather,
): string {
  if (verdict === 'too-cold') return copy.outfit.tooCold(degrees(coldest))
  if (verdict === 'too-warm') return copy.outfit.tooWarm(degrees(warmest))
  if (feel === 'cold') return copy.outfit.ratherCold(degrees(coldest))
  if (feel === 'warm') return copy.outfit.ratherWarm(degrees(warmest))

  return coldest < SHORTS_FROM
    ? copy.outfit.warmEnough(degrees(coldest))
    : copy.outfit.lightEnough(degrees(warmest))
}

/** The outer layer and the footwear are the ones that get wet. */
function rainNote(pieces: readonly (Item | undefined)[]): string | undefined {
  const worn = pieces.filter((item) => item !== undefined)
  const namesOf = (waterproofing: 'none' | 'partial') =>
    worn.filter((item) => protects(item, waterproofing)).map(({ name }) => `“${name}”`)
  const [wet, damp] = [namesOf('none'), namesOf('partial')]

  if (wet.length > 0) return copy.outfit.notWaterproof(wet)
  if (damp.length > 0) return copy.outfit.partlyWaterproof(damp)

  return worn.length === pieces.length ? copy.outfit.waterproof : undefined
}

const protects = (item: Item | undefined, waterproofing: 'none' | 'partial') =>
  item !== undefined && 'waterproofing' in item && item.waterproofing === waterproofing

/** How the worst of these pieces keeps out the rain, when it does not do so fully. */
const wettestOf = (pieces: readonly (Item | undefined)[]) =>
  (['none', 'partial'] as const).find((level) => pieces.some((item) => protects(item, level)))

/** Why a layer or an accessory is worn, or why it is not. */
export function decisionOn(slot: OptionalSlot, look: Look): string {
  const { locked, choices } = look.situation
  const item = itemIn(slot, look)

  if (item && locked.includes(item.id)) return reasons.locked
  const isWanted = choices[slot] === 'wear' || isNeeded(slot, look)
  if (!item && isWanted) return reasons['none-fits']
  if (choices[slot]) return reasons.chosen

  return isAccessorySlot(slot) ? accessoryReason(slot, look) : layerReason(slot, look)
}

const isNeeded = (slot: OptionalSlot, { outfit, situation }: Look) =>
  isAccessorySlot(slot) &&
  situation.choices[slot] !== 'without' &&
  needFor(slot, outfit, situation).isNeeded

function layerReason(slot: 'middle' | 'outer', look: Look): string {
  const { outfit, situation } = look
  const { wet } = situation.weather
  if (!itemIn(slot, look)) {
    const isMissed =
      feelOf(outfit, situation.weather) === 'cold' ||
      (slot === 'outer' && wet && situation.weather.coldest < LAYERS_BELOW)

    return isMissed ? reasons['none-fits'] : reasons['warm-enough']
  }
  if (slot === 'middle' || !wet) return reasons.warmth

  return wet.kind === 'snow' ? reasons.snow : reasons.rain
}

function accessoryReason(slot: AccessorySlot, { outfit, situation }: Look): string {
  const { because } = needFor(slot, outfit, situation)

  return because === 'occasion'
    ? reasons.occasion(copy.occasionsInText[situation.occasion])
    : reasons[because]
}

export function itemIn(slot: OptionalSlot, { outfit, accessories }: Look): Item | undefined {
  return isAccessorySlot(slot) ? accessories.find((item) => slotOf(item) === slot) : outfit[slot]
}

/** What to say about an answer that the screen does not show by itself. */
export function messageFor(
  answer: Answer,
  { locked, weather }: Pick<Situation, 'locked' | 'weather'>,
): string | undefined {
  switch (answer.kind) {
    case 'outfit':
      return answer.startsOver ? copy.outfit.startsOver : undefined
    case 'only-one':
      return locked.length > 0 ? copy.outfit.onlyOneWithLocked : copy.outfit.onlyOne
    case 'nothing-fits': {
      const { because } = answer

      return copy.outfit.nothingFits[because](temperatureFor(because, weather))
    }
    // The screen lists what is missing.
    case 'missing':
      return undefined
    default:
      return answer satisfies never
  }
}

type Obstacle = Extract<Answer, { kind: 'nothing-fits' }>['because']

const temperatureFor = (because: Obstacle, { coldest, warmest }: Weather) =>
  degrees(because === 'too-warm' ? warmest : coldest)

type Around = Omit<ReturnType<typeof suitUpWith>, 'plan'>

/** What to say about an outfit around one item, or why there is none. */
export function messageAround(
  { name }: Item,
  occasionBefore: Occasion,
  around: Around,
  weather: Weather,
): string | undefined {
  const { answer, occasion } = around

  switch (answer.kind) {
    case 'outfit':
    case 'only-one':
      return changesAround(name, occasionBefore, around)
    case 'missing':
      return copy.today.missing(
        answer.slots.map((slot) => copy.outfit.parts[slot]),
        copy.occasionsInText[occasion],
      )
    case 'nothing-fits': {
      const { because } = answer

      return copy.outfit.around.nothingFits[because](name, temperatureFor(because, weather))
    }
    default:
      return answer satisfies never
  }
}

/** What had to change for this item, when something did. */
function changesAround(
  name: string,
  occasionBefore: Occasion,
  { answer, occasion, hasUnlocked }: Around,
): string | undefined {
  const { around } = copy.outfit
  const { [occasionBefore]: before, [occasion]: now } = copy.occasionsInText
  const changes = [
    occasion !== occasionBefore && around.otherOccasion(name, before, now),
    hasUnlocked && around.unlocked,
    answer.kind === 'only-one' && around.onlyOne(name),
  ]

  return changes.filter(Boolean).join(' ') || undefined
}
