import * as z from 'zod'

import { MAIN_SLOTS } from './item-types.ts'
import { itemIdSchema, type ItemId } from './item.ts'
import { piecesOf, type Outfit, type PieceIds } from './outfit.ts'

const pairSchema = z
  .tuple([itemIdSchema, itemIdSchema])
  .refine(([first, second]) => first !== second)
const favoriteSchema = z
  .strictObject({
    base: itemIdSchema,
    bottom: itemIdSchema,
    footwear: itemIdSchema,
    middle: itemIdSchema.exactOptional(),
    outer: itemIdSchema.exactOptional(),
  })
  .refine((pieces) => new Set(Object.values(pieces)).size === Object.keys(pieces).length)

export const preferencesSchema = z.strictObject({
  favorites: z.array(favoriteSchema),
  excluded: z.array(pairSchema),
})
export type Preferences = z.infer<typeof preferencesSchema>
type Pair = z.infer<typeof pairSchema>
type Favorite = z.infer<typeof favoriteSchema>
export type PreferenceChange = ({ favorite: Favorite } | { exclude: Pair }) & { enabled: boolean }

export function favoriteOf({ base, bottom, footwear, middle, outer }: Outfit): Favorite {
  return {
    base: base.id,
    bottom: bottom.id,
    footwear: footwear.id,
    ...(middle && { middle: middle.id }),
    ...(outer && { outer: outer.id }),
  }
}

export const samePieces = (one: PieceIds, other: PieceIds) =>
  MAIN_SLOTS.every((slot) => one[slot] === other[slot])

export function changePreferences(
  current: Preferences = { favorites: [], excluded: [] },
  change: PreferenceChange,
): Preferences {
  const { favorites, excluded } = current
  if ('favorite' in change) {
    const kept = favorites.filter((one) => !samePieces(one, change.favorite))
    return { excluded, favorites: change.enabled ? [...kept, change.favorite] : kept }
  }
  const [one, two] = change.exclude
  const kept = excluded.filter((pair) => !pair.includes(one) || !pair.includes(two))
  return { favorites, excluded: change.enabled ? [...kept, change.exclude] : kept }
}

export function excludedTogether(
  preferences: Preferences | undefined,
  ids: readonly ItemId[],
): boolean {
  return preferences?.excluded.some(([one, two]) => ids.includes(one) && ids.includes(two)) ?? false
}

export function isExcluded(
  preferences: Preferences | undefined,
  outfit: Outfit,
  locked: readonly ItemId[] = [],
): boolean {
  if (!preferences?.excluded.length) return false
  return excludedTogether(preferences, [...piecesOf(outfit).map((item) => item.id), ...locked])
}

/** Keep the first lock when two saved locks now conflict. */
export function compatibleLocks(
  locked: readonly ItemId[],
  preferences: Preferences | undefined,
): ItemId[] {
  const kept: ItemId[] = []
  for (const id of locked) if (!excludedTogether(preferences, [...kept, id])) kept.push(id)
  return kept
}
