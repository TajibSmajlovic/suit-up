import { mutationOptions, queryOptions, type QueryClient } from '@tanstack/react-query'

import type { Item, ItemId, WardrobeId } from '@/domain/item.ts'
import { changePreferences, type PreferenceChange } from '@/domain/preferences.ts'
import {
  wardrobeSchema,
  findChosen,
  wardrobesSchema,
  type Wardrobe,
  type Wardrobes,
} from '@/domain/wardrobe.ts'

import { connect, type AppDatabase } from './database.ts'
import { refreshItems, requireWardrobe } from './items.ts'

/** Which wardrobe is open belongs to this phone, so it does not travel with a backup. */
const CHOSEN_WARDROBE = 'suitup-chosen-wardrobe'

export const wardrobesQuery = queryOptions({
  queryKey: ['wardrobes'],
  queryFn: async () => {
    const wardrobes = await readWardrobes(await connect())

    return { wardrobes, chosen: findChosen(wardrobes, localStorage.getItem(CHOSEN_WARDROBE)) }
  },
})

export const chooseWardrobeMutation = mutationOptions({
  mutationFn: async (id: WardrobeId) => localStorage.setItem(CHOSEN_WARDROBE, id),
  onSuccess: (_result, _id, _context, { client }) => refreshWardrobes(client),
})

export const preferenceMutation = mutationOptions({
  mutationFn: async ({ id, change }: { id: WardrobeId; change: PreferenceChange }) => {
    const db = await connect()
    const transaction = db.transaction('wardrobes', 'readwrite')
    const current = wardrobeSchema.parse(await transaction.store.get(id))
    const preferences = changePreferences(current.preferences, change)
    await transaction.store.put({ ...current, preferences })
    await transaction.done
  },
  onSuccess: (_result, _variables, _context, { client }) => refreshWardrobes(client),
})

type WardrobeWithItems = { wardrobe: Wardrobe; itemIds?: readonly ItemId[] }

/** Also opens the wardrobe. */
export const saveWardrobeMutation = mutationOptions({
  mutationFn: async ({ wardrobe, itemIds }: WardrobeWithItems) => {
    await storeWardrobe(await connect(), wardrobe, itemIds)
    localStorage.setItem(CHOSEN_WARDROBE, wardrobe.id)
  },
  onSuccess: (_result, _variables, _context, { client }) => refreshAll(client),
})

type Deletion = { id: WardrobeId; moveItemsTo: WardrobeId }

/** Also opens the wardrobe that got the items. Gives back their ids, so that saving with them undoes it. */
export const deleteWardrobeMutation = mutationOptions({
  mutationFn: async (deletion: Deletion) => {
    const movedIds = await deleteWardrobe(await connect(), deletion)
    localStorage.setItem(CHOSEN_WARDROBE, deletion.moveItemsTo)

    return movedIds
  },
  onSuccess: (_result, _variables, _context, { client }) => refreshAll(client),
})

type Move = { itemIds: readonly ItemId[]; to: WardrobeId }

export const moveItemsMutation = mutationOptions({
  mutationFn: async (move: Move) => moveItems(await connect(), move),
  onSuccess: (_result, _move, _context, { client }) => refreshItems(client),
})

export function refreshAll(client: QueryClient): Promise<unknown> {
  return Promise.all([refreshItems(client), refreshWardrobes(client)])
}

function refreshWardrobes(client: QueryClient): Promise<void> {
  return client.invalidateQueries({ queryKey: wardrobesQuery.queryKey, refetchType: 'all' })
}

/** By name, in the alphabet of the phone's language. */
export async function readWardrobes(database: AppDatabase): Promise<Wardrobes> {
  const wardrobes = await database.getAll('wardrobes')

  return wardrobesSchema.parse(
    wardrobes.toSorted((one, other) => one.name.localeCompare(other.name)),
  )
}

/** Adds or renames a wardrobe, and moves these items into it. */
export async function storeWardrobe(
  database: AppDatabase,
  wardrobe: Wardrobe,
  itemIds: readonly ItemId[] = [],
): Promise<void> {
  const transaction = database.transaction(['wardrobes', 'items'], 'readwrite')

  const wardrobes = transaction.objectStore('wardrobes')
  const current = await wardrobes.get(wardrobe.id)
  await wardrobes.put(
    current?.preferences ? { ...wardrobe, preferences: current.preferences } : wardrobe,
  )
  await moveInto(transaction.objectStore('items'), wardrobe.id, itemIds)
  await transaction.done
}

export async function moveItems(database: AppDatabase, { itemIds, to }: Move): Promise<void> {
  const transaction = database.transaction(['wardrobes', 'items'], 'readwrite')

  await requireWardrobe(transaction.objectStore('wardrobes'), to)
  await moveInto(transaction.objectStore('items'), to, itemIds)
  await transaction.done
}

/** The items move to another wardrobe, so the last wardrobe can never be deleted. */
export async function deleteWardrobe(
  database: AppDatabase,
  { id, moveItemsTo }: Deletion,
): Promise<ItemId[]> {
  if (id === moveItemsTo) throw new Error(`Wardrobe ${id} cannot take its own items.`)

  const transaction = database.transaction(['wardrobes', 'items'], 'readwrite')
  const wardrobes = transaction.objectStore('wardrobes')
  const items = transaction.objectStore('items')
  await requireWardrobe(wardrobes, moveItemsTo)

  const itemIds = (await items.getAll())
    .filter(({ wardrobeId }) => wardrobeId === id)
    .map((item) => item.id)
  await moveInto(items, moveItemsTo, itemIds)
  await wardrobes.delete(id)
  await transaction.done

  return itemIds
}

type ItemStore = {
  get: (id: ItemId) => Promise<Item | undefined>
  put: (item: Item) => Promise<string>
}

/** An item that was deleted meanwhile stays deleted. */
async function moveInto(items: ItemStore, wardrobeId: WardrobeId, itemIds: readonly ItemId[]) {
  await Promise.all(
    itemIds.map(async (id) => {
      const item = await items.get(id)
      if (item) await items.put({ ...item, wardrobeId })
    }),
  )
}
