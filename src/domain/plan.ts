import * as z from 'zod'

import { accessoryOptions, chooseAccessories, needFor } from './accessories.ts'
import { isAccessorySlot } from './item-types.ts'
import { itemIdSchema, OCCASIONS, type Item, type ItemId, type Occasion } from './item.ts'
import type { Weather } from './outfit-score.ts'
import {
  differences,
  findOutfit,
  layersFit,
  pieceIdsOf,
  pieceIdsSchema,
  slotOf,
  withPiece,
  type Outfit,
} from './outfit.ts'
import { choicesSchema, type Choices, type OptionalSlot, type Situation } from './situation.ts'
import { layerFor, replacementsFor, suggest, type Answer } from './suggest.ts'
import { RECENT_WEIGHTS } from './suggestion-rules.ts'
import type { Wear } from './worn.ts'

const shownSchema = z.strictObject({
  pieces: pieceIdsSchema,
  /** So that Previous brings the same ones back. */
  accessories: z.array(itemIdSchema),
})

type Shown = z.infer<typeof shownSchema>

/** What Suit up suggested for one occasion, and what the owner changed about it. */
const suggestionSchema = z.strictObject({
  pieces: pieceIdsSchema,
  /** The outfits before this one, oldest first. */
  earlier: z.array(shownSchema),
  /** Newest first, including a gap when the outfit had no scarf. */
  recentScarves: z.array(itemIdSchema.nullable()),
  choices: choicesSchema,
  /** They stay when the next outfit comes. */
  locked: z.array(itemIdSchema),
  /** Accessories that the owner put in place of the chosen ones. The next outfit gets its own. */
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
/** What the owner decided. It holds for the next outfit too. */
type Decisions = Pick<Suggestion, 'choices' | 'locked'>

export const EMPTY_PLAN: Plan = {
  dayEndsAt: 0,
  isForTonight: false,
  occasion: 'work',
  suggestions: {},
}

/** The saved plan when it is for this day. A new day starts empty, with the same occasion. */
export function planFor(dayEndsAt: number, saved: Plan): Plan {
  return isSameDay(saved.dayEndsAt, dayEndsAt)
    ? { ...saved, dayEndsAt }
    : { ...EMPTY_PLAN, dayEndsAt, occasion: saved.occasion }
}

/** When the clocks change, the same midnight comes an hour earlier or later in the next forecast. */
export const isSameDay = (dayEndsAt: number, other: number) =>
  Math.abs(dayEndsAt - other) <= CLOCK_CHANGE

const CLOCK_CHANGE = 3_600_000

/** What a plan is made from: the clothes of the open wardrobe, the weather of the day, and what was worn lately. */
export type Conditions = Readonly<{
  items: readonly Item[]
  weather: Weather
  worn: readonly Wear[]
}>

export type Look = Readonly<{
  outfit: Outfit
  accessories: readonly Item[]
  situation: Situation
}>

/** @returns nothing before the first suggestion, or when an item is unavailable or the layers no longer fit. */
export function lookFor(plan: Plan, conditions: Conditions): Look | undefined {
  const suggestion = plan.suggestions[plan.occasion]
  const outfit = suggestion && findOutfit(suggestion.pieces, cleanAmong(conditions.items))
  if (!outfit) return undefined

  const situation = situationFor(plan, conditions)

  return {
    outfit,
    accessories: chooseAccessories(outfit, situation, suggestion.picked, suggestion),
    situation,
  }
}

const cleanAmong = (items: readonly Item[]) => items.filter(({ status }) => status === 'clean')

export function situationFor(
  plan: Plan,
  conditions: Conditions,
  { choices, locked }: Decisions = decisionsIn(plan, conditions),
): Situation {
  const clean = cleanAmong(conditions.items)
  const isHere = (id: ItemId) => clean.some((item) => item.id === id)

  return { ...conditions, occasion: plan.occasion, choices, locked: locked.filter(isHere) }
}

function decisionsIn({ suggestions, occasion }: Plan, { items }: Conditions): Decisions {
  const saved = suggestions[occasion]
  if (!saved) return { choices: {}, locked: [] }

  // Editing the fit can invalidate two locks on an outfit that Today can no longer show.
  const { pieces, locked, choices } = saved
  if (
    pieces.middle &&
    pieces.outer &&
    locked.includes(pieces.middle) &&
    locked.includes(pieces.outer)
  ) {
    const middle = items.find((item) => item.id === pieces.middle)
    const outer = items.find((item) => item.id === pieces.outer)
    if (!layersFit(middle, outer))
      return { choices, locked: locked.filter((id) => id !== pieces.middle) }
  }

  return { choices, locked }
}

type Next = Readonly<{ plan: Plan; answer: Answer }>

/** The next outfit for the chosen occasion. The plan stays as it was when there is none. */
export function suitUp(plan: Plan, conditions: Conditions, random: number): Next {
  return nextOutfit(plan, conditions, random, decisionsIn(plan, conditions))
}

type Around = Next &
  Readonly<{
    /** What the outfit is for, also when there is none. */
    occasion: Occasion
    hasUnlocked: boolean
  }>

/**
 * An outfit around one clean item of the open wardrobe, which gets locked. When the item is not for the chosen
 * occasion, the plan changes to one that it is for. Other locks stay, unless nothing goes with all of them. The plan
 * stays as it was when there is no outfit.
 */
export function suitUpWith(item: Item, plan: Plan, conditions: Conditions, random: number): Around {
  const occasion =
    [plan.occasion, ...OCCASIONS].find((other) => item.occasions.includes(other)) ?? plan.occasion
  const forItem = withOccasion(plan, occasion)
  const slot = slotOf(item)
  const { choices, locked } = decisionsIn(forItem, conditions)
  const freeChoices = Object.fromEntries(
    Object.entries(choices).filter(([decided]) => decided !== slot),
  )
  const isInItsPlace = (id: ItemId) =>
    conditions.items.some((other) => other.id === id && slotOf(other) === slot)
  const others = locked.filter((id) => !isInItsPlace(id))

  const attempt = (kept: readonly ItemId[]): Next => {
    const decisions = { choices: freeChoices, locked: [...kept, item.id] }
    const next = nextOutfit(forItem, conditions, random, decisions)

    // Then the present outfit has the item already, and only the lock is new.
    return next.answer.kind === 'only-one'
      ? { ...next, plan: change(forItem, () => decisions) }
      : next
  }
  const around = (next: Next, hasUnlocked: boolean): Around =>
    hasOutfit(next.answer)
      ? { ...next, occasion, hasUnlocked }
      : { plan, answer: next.answer, occasion, hasUnlocked: false }
  const withOthers = attempt(others)
  if (others.length === 0 || hasOutfit(withOthers.answer)) {
    return around(withOthers, false)
  }

  return around(attempt([]), true)
}

/** Whether there is an outfit to show, a new one or the present one. */
export const hasOutfit = ({ kind }: Answer): boolean => kind === 'outfit' || kind === 'only-one'

function nextOutfit(
  plan: Plan,
  conditions: Conditions,
  random: number,
  decisions: Decisions,
): Next {
  const present = plan.suggestions[plan.occasion]
  const look = lookFor(plan, conditions)
  const shown = present ? [...present.earlier, shownIn(present, look)] : []
  const answer = suggest(
    situationFor(plan, conditions, decisions),
    shown.map(({ pieces }) => pieces),
    random,
  )
  if (answer.kind !== 'outfit') return { plan, answer }

  const next = {
    ...decisions,
    pieces: pieceIdsOf(answer.outfit),
    // A new round forgets the others, but Previous still leads to the last one.
    earlier: answer.startsOver ? shown.slice(-1) : shown,
    recentScarves: present ? scarvesAfter(present, look) : [],
    picked: [],
  }

  return { plan: withSuggestion(plan, next), answer }
}

const shownIn = ({ pieces }: Suggestion, look: Look | undefined): Shown => ({
  pieces,
  accessories: look?.accessories.map(({ id }) => id) ?? [],
})

function scarvesAfter({ recentScarves }: Suggestion, look: Look | undefined) {
  const scarf = look?.accessories.find(({ type }) => type === 'scarf')

  return [scarf?.id ?? null, ...recentScarves].slice(0, RECENT_WEIGHTS.length)
}

/**
 * Goes back to the outfit shown before this one, with its accessories. It goes round, so the present one is not lost
 * either. A lock or a choice about a layer that the outfit does not keep to is taken back.
 *
 * @returns nothing when there is no other outfit with all of its pieces clean and here.
 */
export function goBack(plan: Plan, look: Look): Plan | undefined {
  const suggestion = plan.suggestions[plan.occasion]
  if (!suggestion) return undefined

  const { earlier, choices, locked } = suggestion
  const clean = cleanAmong(look.situation.items)
  const previous = earlier.findLast(
    ({ pieces }) => findOutfit(pieces, clean) && differences(look.outfit, pieces) > 0,
  )
  if (!previous) return undefined

  const { pieces, accessories } = previous
  const worn = new Set([...Object.values(pieces), ...accessories])
  const isKept = ([slot, choice]: [string, string]) =>
    (slot !== 'middle' && slot !== 'outer') || (choice === 'wear') === slot in pieces

  return withSuggestion(plan, {
    pieces,
    earlier: [shownIn(suggestion, look), ...earlier.filter((shown) => shown !== previous)],
    recentScarves: scarvesAfter(suggestion, look),
    choices: Object.fromEntries(Object.entries(choices).filter(isKept)),
    locked: locked.filter((id) => worn.has(id)),
    picked: accessories,
  })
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
        : withOutfit(look, withPiece(look.outfit, slot, next), picked)),
    })),
  }
}

/** Another main piece can end the need for an accessory: no belt with shorts, no umbrella over a raincoat. */
function withOutfit(
  { outfit, accessories, situation }: Look,
  next: Outfit,
  picked: Suggestion['picked'],
) {
  const isDone = (item: Item) => {
    const slot = slotOf(item)

    return (
      isAccessorySlot(slot) &&
      needFor(slot, outfit, situation).isNeeded &&
      !needFor(slot, next, situation).isNeeded
    )
  }
  const done = new Set(accessories.filter(isDone).map(({ id }) => id))

  return { pieces: pieceIdsOf(next), picked: picked.filter((id) => !done.has(id)) }
}

/** Goes around: after the last one comes the first. */
function itemAfter(item: Item, { outfit, accessories, situation }: Look): Item | undefined {
  const slot = slotOf(item)
  const free = { ...situation, locked: situation.locked.filter((id) => id !== item.id) }
  const options = isAccessorySlot(slot)
    ? accessoryOptions(slot, outfit, free, {
        chosen: accessories.slice(0, accessories.indexOf(item)),
      })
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

  return change(plan, ({ picked }) => ({
    choices,
    locked,
    ...(isAccessorySlot(slot)
      ? {}
      : withOutfit(
          look,
          withPiece(outfit, slot, layerFor(slot, outfit, { ...situation, choices, locked })),
          picked,
        )),
  }))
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
