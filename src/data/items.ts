import { mutationOptions, queryOptions, type QueryClient } from '@tanstack/react-query'
import * as z from 'zod'

import { imageIdsOf, itemSchema, type ImageId, type Item, type WardrobeId } from '@/domain/item.ts'

import { connect, type AppDatabase } from './database.ts'

const storedItems = z.array(itemSchema)

/** A picture never changes under its id: a new picture gets a new id. */
export type Pictures = ReadonlyMap<ImageId, Blob>

export const itemsQuery = queryOptions({
  queryKey: ['items'],
  queryFn: async () => readItems(await connect()),
})

export const imageQuery = (id: ImageId) =>
  queryOptions({
    queryKey: ['images', id],
    queryFn: async () => readImage(await connect(), id),
  })

type ItemsWithNewPictures = { items: readonly Item[]; newPictures?: Pictures }

export const saveItemsMutation = mutationOptions({
  mutationFn: async ({ items, newPictures }: ItemsWithNewPictures) => {
    await storeItems(await connect(), items, newPictures)
    askToKeepData()
  },
  onSuccess: (_result, _variables, _context, { client }) => refreshItems(client),
})

/** Gives back the pictures, so that saving the item with them undoes it. */
export const deleteItemMutation = mutationOptions({
  mutationFn: async (item: Item) => deleteItem(await connect(), item),
  onSuccess: (_result, _variables, _context, { client }) => refreshItems(client),
})

/** The list is read again before the next screen shows it, so it never opens with an old one. */
export function refreshItems(client: QueryClient): Promise<void> {
  return client.invalidateQueries({ queryKey: itemsQuery.queryKey, refetchType: 'all' })
}

/** Without this the browser may clear everything when the phone runs out of space. */
function askToKeepData(): void {
  void navigator.storage.persist()
}

export async function readItems(database: AppDatabase): Promise<Item[]> {
  return storedItems.parse(await database.getAll('items'))
}

export async function readImage(database: AppDatabase, id: ImageId): Promise<Blob> {
  const image = await database.get('images', id)
  if (!image) throw new Error(`Image ${id} is missing from the database.`)

  return image
}

/**
 * Adds or replaces items together with their new pictures, and drops the pictures they no longer use.
 * Everything is stored or nothing.
 */
export async function storeItems(
  database: AppDatabase,
  items: readonly Item[],
  newPictures: Pictures = new Map(),
): Promise<void> {
  const transaction = database.transaction(['wardrobes', 'items', 'images'], 'readwrite')
  const itemStore = transaction.objectStore('items')
  const images = transaction.objectStore('images')
  const wardrobes = transaction.objectStore('wardrobes')

  const writing = Promise.all(
    items.map(async (item) => {
      await requireWardrobe(wardrobes, item.wardrobeId)
      const imageIds = imageIdsOf(item)
      const previous = await itemStore.get(item.id)
      const unusedIds = previous ? imageIdsOf(previous).filter((id) => !imageIds.includes(id)) : []

      await Promise.all([
        itemStore.put(item),
        ...imageIds.flatMap((id) => {
          const picture = newPictures.get(id)

          return picture ? [images.put(picture, id)] : []
        }),
        ...unusedIds.map((id) => images.delete(id)),
      ])
    }),
  ).catch((error: unknown) => {
    // The database cancels only for its own errors. The other items may be written already.
    transaction.abort()
    throw error
  })

  await Promise.all([writing, transaction.done])
}

type WardrobeStore = { getKey: (id: WardrobeId) => Promise<string | undefined> }

/** The picture of this item is gone from the database. */
export class LostPictureError extends Error {
  readonly itemName: string

  constructor({ id, name }: Item) {
    super(`A picture of item ${id} is missing from the database.`)
    this.itemName = name
  }
}

/** Another window may have deleted it. An item in no wardrobe would be on no screen. */
export async function requireWardrobe(wardrobes: WardrobeStore, id: WardrobeId): Promise<void> {
  if (!(await wardrobes.getKey(id))) throw new Error(`Wardrobe ${id} does not exist.`)
}

export async function deleteItem(database: AppDatabase, item: Item): Promise<Pictures> {
  const transaction = database.transaction(['items', 'images'], 'readwrite')
  const images = transaction.objectStore('images')
  const imageIds = imageIdsOf(item)

  const pictures = new Map<ImageId, Blob>()
  await Promise.all(
    imageIds.map(async (id) => {
      const picture = await images.get(id)
      if (picture) pictures.set(id, picture)
    }),
  )

  await Promise.all([
    transaction.objectStore('items').delete(item.id),
    ...imageIds.map((id) => images.delete(id)),
    transaction.done,
  ])

  return pictures
}
