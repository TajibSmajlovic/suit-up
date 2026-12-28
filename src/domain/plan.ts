import * as z from 'zod'

import { accessoryOptions, chooseAccessories } from './accessories.ts'
import { isAccessorySlot } from './item-types.ts'
import { itemIdSchema, OCCASIONS, type Item, type ItemId, type Occasion } from './item.ts'
import type { Weather } from './outfit-score.ts'
import { findOutfit, pieceIdsOf, pieceIdsSchema, slotOf, withPiece, type Outfit } from './outfit.ts'
import { choicesSchema, type Choices, type OptionalSlot, type Situation } from './situation.ts'
import { layerFor, replacementsFor, suggest, type Answer } from './suggest.ts'
import { RECENT_WEIGHTS } from './suggestion-rules.ts'
import type { Wear } from './worn.ts'

/** What Suit up suggested for one occasion, and what the owner changed about it. */
const suggestionSchema = z.strictObject({
  pieces: pieceIdsSchema,
  /** The outfits before this one, oldest first. */
  earlier: z.array(pieceIdsSchema),
  /** Newest first, including a gap when the outfit had no scarf. */
  recentScarves: z.array(itemIdSchema.nullable()).default([]),
  choices: choicesSchema,
  /** They stay when the next outfit comes. */
  locked: z.array(itemIdSchema),
  /** Accessories that he put in place of the chosen ones. The next outfit gets its own. */
  picked: z.array(itemIdSchema),
})

/** The day's plan remembers past scarves. The current accessories still follow the weather. */
export const planSchema = z.strictObject({
  /** The midnight after the day it is for. */
  dayEndsAt: z.number(),
  /** In the evening, whether it is for going out tonight instead of for tomorrow. */
  isForTonight: z.boolean(),
  occasion: z.enum(OCCASIONS),
  suggestions: z.partialRecord(z.enum(OCCASIONS), suggestionSchema),
})

export type Plan = z.infer<typeof planSchema>
type Suggestion = z.infer<typeof suggestionSchema>

export const EMPTY_PLAN: Plan = {
  dayEndsAt: 0,
  isForTonight: false,
  occasion: 'work',
  suggestions: {},
}

/** The saved plan when it is for this day. A new day starts empty, with the same occasion. */
export function planFor(dayEndsAt: number, saved: Plan): Plan {
  return saved.dayEndsAt === dayEndsAt
    ? saved
    : { ...EMPTY_PLAN, dayEndsAt, occasion: saved.occasion }
}

/** What a plan is made from: the clothes of the open wardrobe, the weather of the day, and what was worn lately. */
export type Conditions = Readonly<{
  items: readonly Item[]
  weather: Weather
  worn: readonly Wear[]
}>

/** An outfit as it is worn, from the outside in. */
export type Look = Readonly<{
  outfit: Outfit
  accessories: readonly Item[]
  situation: Situation
}>

/** @returns nothing before the first suggestion, or when one of its pieces is not clean or not here. */
export function lookFor(plan: Plan, conditions: Conditions): Look | undefined {
  const suggestion = plan.suggestions[plan.occasion]
  const clean = conditions.items.filter(({ status }) => status === 'clean')
  const outfit = suggestion && findOutfit(suggestion.pieces, clean)
  if (!outfit) return undefined

  const situation = situationFor(plan, conditions)

  return {
    outfit,
    accessories: chooseAccessories(outfit, situation, suggestion.picked, suggestion.recentScarves),
    situation,
  }
}

export function situationFor(plan: Plan, conditions: Conditions): Situation {
  const { occasion, suggestions } = plan
  const { choices = {}, locked = [] } = suggestions[occasion] ?? {}
  const isHere = (id: ItemId) =>
    conditions.items.some((item) => item.id === id && item.status === 'clean')

  return { ...conditions, occasion, choices, locked: locked.filter(isHere) }
}

/** The next outfit for the chosen occasion. The plan stays as it was when there is none. */
export function suitUp(
  plan: Plan,
  conditions: Conditions,
  random: number,
): { plan: Plan; answer: Answer } {
  const {
    pieces,
    earlier = [],
    recentScarves = [],
    ...kept
  } = plan.suggestions[plan.occasion] ?? {}
  const shown = pieces ? [...earlier, pieces] : earlier
  const answer = suggest(situationFor(plan, conditions), shown, random)
  if (answer.kind !== 'outfit') return { plan, answer }

  const scarf =
    pieces && lookFor(plan, conditions)?.accessories.find((item) => item.type === 'scarf')
  const next = {
    choices: {},
    locked: [],
    ...kept,
    pieces: pieceIdsOf(answer.outfit),
    earlier: answer.startsOver ? [] : shown,
    recentScarves: pieces
      ? [scarf?.id ?? null, ...recentScarves].slice(0, RECENT_WEIGHTS.length)
      : [],
    picked: [],
  }

  return { plan: withSuggestion(plan, next), answer }
}

export function toggleLock(plan: Plan, id: ItemId): Plan {
  return change(plan, ({ locked }) => ({
    locked: locked.includes(id) ? locked.filter((other) => other !== id) : [...locked, id],
  }))
}

export function unlockAll(plan: Plan): Plan {
  return change(plan, () => ({ locked: [] }))
}

/**
 * Puts the next best item in place of this one, while the rest stays.
 *
 * @returns nothing when no other item goes with the rest.
 */
export function replace(
  plan: Plan,
  look: Look,
  item: Item,
): { plan: Plan; next: Item } | undefined {
  const next = itemAfter(item, look)
  if (!next) return undefined
  const slot = slotOf(item)

  return {
    next,
    plan: change(plan, ({ locked, picked }) => ({
      locked: locked.filter((id) => id !== item.id),
      ...(isAccessorySlot(slot)
        ? { picked: [...picked.filter((id) => id !== item.id), next.id] }
        : { pieces: pieceIdsOf(withPiece(look.outfit, slot, next)) }),
    })),
  }
}

/** Goes around: after the last one comes the first. */
function itemAfter(item: Item, { outfit, accessories, situation }: Look): Item | undefined {
  const slot = slotOf(item)
  const free = { ...situation, locked: situation.locked.filter((id) => id !== item.id) }
  const options = isAccessorySlot(slot)
    ? accessoryOptions(slot, outfit, free, accessories.slice(0, accessories.indexOf(item)))
    : replacementsFor(slot, outfit, free)
  const next = options[(options.findIndex(({ id }) => id === item.id) + 1) % options.length]

  return next?.id === item.id ? undefined : next
}

/** Decides about a layer or an accessory. Without a choice, Suit up decides again. */
export function choose(
  plan: Plan,
  look: Look,
  slot: OptionalSlot,
  choice: Choices[OptionalSlot] | undefined,
): Plan {
  const { outfit, accessories, situation } = look
  const { [slot]: _previous, ...others } = situation.choices
  const choices = choice ? { ...others, [slot]: choice } : others
  const inSlot = [...accessories, outfit.middle, outfit.outer].find(
    (item) => item && slotOf(item) === slot,
  )
  const locked = situation.locked.filter((id) => id !== inSlot?.id)
  const layer = isAccessorySlot(slot)
    ? {}
    : {
        pieces: pieceIdsOf(
          withPiece(outfit, slot, layerFor(slot, outfit, { ...situation, choices, locked })),
        ),
      }

  return change(plan, () => ({ choices, locked, ...layer }))
}

function change(plan: Plan, toChanges: (suggestion: Suggestion) => Partial<Suggestion>): Plan {
  const suggestion = plan.suggestions[plan.occasion]

  return suggestion ? withSuggestion(plan, { ...suggestion, ...toChanges(suggestion) }) : plan
}

function withSuggestion(plan: Plan, suggestion: Suggestion): Plan {
  return { ...plan, suggestions: { ...plan.suggestions, [plan.occasion]: suggestion } }
}

export function withOccasion(plan: Plan, occasion: Occasion): Plan {
  return { ...plan, occasion }
}
