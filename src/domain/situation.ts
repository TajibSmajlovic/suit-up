import * as z from 'zod'

import { ACCESSORY_SLOTS, type Slot } from './item-types.ts'
import type { Item, ItemId, Occasion } from './item.ts'
import type { Weather } from './outfit-score.ts'
import { slotOf } from './outfit.ts'
import type { Preferences } from './preferences.ts'
import type { Wear } from './worn.ts'

export const OPTIONAL_SLOTS = ['middle', 'outer', ...ACCESSORY_SLOTS] as const

export type OptionalSlot = (typeof OPTIONAL_SLOTS)[number]

/** Suit up chooses automatically for slots without an explicit choice. */
export const choicesSchema = z.partialRecord(z.enum(OPTIONAL_SLOTS), z.enum(['wear', 'without']))

export type Choices = z.infer<typeof choicesSchema>

/** Everything that a suggestion depends on. */
export type Situation = Readonly<{
  preferences?: Preferences | undefined
  items: readonly Item[]
  occasion: Occasion
  weather: Weather
  /** What was worn lately, in any order. */
  worn: readonly Wear[]
  /** The tops of the other outfit on the same day. People have seen them, so they stay at home when there is a choice. */
  seenTops: readonly ItemId[]
  choices: Choices
  /** They stay, whatever else changes. */
  locked: readonly ItemId[]
}>

export function cleanIn(slot: Slot, { items }: Situation): Item[] {
  return items.filter((item) => slotOf(item) === slot && item.status === 'clean')
}

/** It goes before every other rule. */
export function lockedIn(slot: Slot, situation: Situation): Item | undefined {
  return cleanIn(slot, situation).find(({ id }) => situation.locked.includes(id))
}

/** Those that pass, or all of them when none does: wet shoes are better than no shoes. */
export function preferring(items: readonly Item[], passes: (item: Item) => boolean): Item[] {
  const passing = items.filter(passes)

  return passing.length > 0 ? passing : [...items]
}
