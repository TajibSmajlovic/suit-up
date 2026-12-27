import { queryOptions } from '@tanstack/react-query'
import * as z from 'zod'

import { itemSchema, type ImageId, type Item } from '@/domain/item.ts'

import { connect, type KlozetDatabase } from './database.ts'

const storedItems = z.array(itemSchema)

export const itemsQuery = queryOptions({
  queryKey: ['items'],
  queryFn: async () => readItems(await connect()),
})

export const imageQuery = (id: ImageId) =>
  queryOptions({
    queryKey: ['images', id],
    queryFn: async () => readImage(await connect(), id),
  })

export async function readItems(database: KlozetDatabase): Promise<Item[]> {
  return storedItems.parse(await database.getAll('items'))
}

export async function readImage(database: KlozetDatabase, id: ImageId): Promise<Blob> {
  const image = await database.get('images', id)
  if (!image) throw new Error(`Image ${id} is missing from the database.`)

  return image
}

/**
 * Stores both or neither. The item goes first: when it cannot be stored nothing has been written
 * yet, and any write that fails later cancels the whole transaction.
 */
export async function storeItem(
  database: KlozetDatabase,
  item: Item,
  drawing: Blob,
): Promise<void> {
  const transaction = database.transaction(['items', 'images'], 'readwrite')

  await Promise.all([
    transaction.objectStore('items').put(item),
    transaction.objectStore('images').put(drawing, item.drawingId),
    transaction.done,
  ])
}
