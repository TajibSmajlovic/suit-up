import { mutationOptions, queryOptions } from '@tanstack/react-query'

import type { ItemDraft } from '@/domain/item-draft.ts'
import { imageIdSchema, itemIdSchema, type ImageId, type WardrobeId } from '@/domain/item.ts'
import { parsePackage, type PackagedItem } from '@/domain/package.ts'
import { startReview, type ImportedItem, type Review } from '@/domain/review.ts'

import { connect, type AppDatabase } from './database.ts'
import { readImage, readItems, type Pictures } from './items.ts'
import { looksSame, shrinkPicture } from './picture-file.ts'
import { readJson, readZip } from './zip-file.ts'

const CONTENTS_FILE = 'items.json'

/** A picture takes some megabytes of memory while it is open, and a package can hold hundreds. */
const ITEMS_AT_ONCE = 4

/** The pictures are stored only when their items are saved. */
export type OpenReview = Review & { pictures: Pictures }

/** Reviews live in memory. Reopening the package after a restart brings back unsaved items. */
export const reviewQuery = queryOptions({
  queryKey: ['review'],
  queryFn: (): OpenReview | null => null,
  gcTime: Infinity,
})

type ChosenPackage = { file: Blob; wardrobeId: WardrobeId }

/** Gives back nothing when the file is not a package. Then an earlier review stays open. */
export const openPackageMutation = mutationOptions({
  mutationFn: async ({ file, wardrobeId }: ChosenPackage) =>
    readPackage(await connect(), file, wardrobeId),
  onSuccess: (review, _chosen, _context, { client }) => {
    if (review) client.setQueryData(reviewQuery.queryKey, review)
  },
})

/** Reads all of a package and compares it with the items in the app. Nothing is stored. */
export async function readPackage(
  database: AppDatabase,
  file: Blob,
  wardrobeId: WardrobeId,
): Promise<OpenReview | undefined> {
  const files = await readZip(file)
  const packaged = parsePackage(readJson(files, CONTENTS_FILE))
  if (!files || !packaged) return undefined

  const owned = await readItems(database)
  const byId = new Map(owned.map((item) => [item.id, item]))
  const pictures = new Map<ImageId, Blob>()

  /** A matching picture keeps its ID. An unreadable one cannot update its placement. */
  async function readPicture(path: string | undefined, currentId: ImageId | undefined) {
    const bytes = path === undefined ? undefined : files?.get(path)
    const picture = bytes && (await shrinkPicture(new Blob([bytes])))
    if (!picture) return undefined

    const current = currentId && (await readImage(database, currentId))
    if (current && (await looksSame(picture, current))) return currentId

    const id = imageIdSchema.parse(crypto.randomUUID())
    pictures.set(id, picture)

    return id
  }

  async function readItem(item: PackagedItem): Promise<ImportedItem> {
    const id = item.id ?? itemIdSchema.parse(crypto.randomUUID())
    const current = byId.get(id)
    const drawingId = await readPicture(item.drawing, current?.drawingId)
    const photoId = await readPicture(item.photo, current?.photoId)

    const draft: ItemDraft = { ...item.properties, id, wardrobeId, status: 'clean' }
    if (drawingId && drawingId !== current?.drawingId) {
      draft.drawingId = drawingId
      // A new drawing without a placement clears the old placement.
      draft.figure = item.figure
    } else if (drawingId && item.figure) {
      draft.figure = item.figure
    }
    if (photoId && photoId !== current?.photoId) draft.photoId = photoId

    return { draft, unsure: item.unsure }
  }

  const imported = await mapInGroups(packaged, readItem)

  return { ...startReview(wardrobeId, imported, owned), pictures }
}

async function mapInGroups<Value, Result>(
  values: readonly Value[],
  read: (value: Value) => Promise<Result>,
): Promise<Result[]> {
  const results: Result[] = []
  for (let start = 0; start < values.length; start += ITEMS_AT_ONCE) {
    // oxlint-disable-next-line no-await-in-loop -- One group after another keeps the memory free.
    results.push(...(await Promise.all(values.slice(start, start + ITEMS_AT_ONCE).map(read))))
  }

  return results
}
