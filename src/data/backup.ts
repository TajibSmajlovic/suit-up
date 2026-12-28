import { mutationOptions, queryOptions } from '@tanstack/react-query'
import { strToU8, zipSync } from 'fflate'
import * as z from 'zod'

import { imageIdSchema, imageIdsOf, itemSchema, type ImageId } from '@/domain/item.ts'
import { MOST_ITEMS } from '@/domain/package.ts'
import { wardrobesSchema } from '@/domain/wardrobe.ts'
import { wornOutfitSchema } from '@/domain/worn.ts'

import { connect, type AppDatabase } from './database.ts'
import { LostPictureError, readItems, type Pictures } from './items.ts'
import { readWardrobes, refreshAll } from './wardrobes.ts'
import { readWorn, refreshWorn } from './worn.ts'
import { readJson, readZip } from './zip-file.ts'

const CONTENTS_FILE = 'backup.json'
const LAST_BACKUP = 'suitup-last-backup'

/** The kinds of pictures the app stores. In the zip each one has its usual name, so any computer opens it. */
const EXTENSIONS = {
  'image/webp': 'webp',
  'image/png': 'png',
  'image/svg+xml': 'svg',
} as const

type PictureType = keyof typeof EXTENSIONS

const isPictureType = (type: string): type is PictureType => Object.hasOwn(EXTENSIONS, type)

const pictureTypes = Object.keys(EXTENSIONS).filter(isPictureType)

/** Never edit it: a file from then may be the only copy left. */
const version1Schema = z.strictObject({
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  wardrobes: wardrobesSchema,
  items: z.array(itemSchema).max(MOST_ITEMS),
  pictures: z.array(z.strictObject({ id: imageIdSchema, type: z.enum(pictureTypes) })),
})

/**
 * A backup holds everything exactly as the database does. When a stored shape changes, this gets another
 * version and still has to read the older ones.
 */
const version2Schema = version1Schema.extend({
  version: z.literal(2),
  worn: z.array(wornOutfitSchema),
})

const contentsSchema = z.discriminatedUnion('version', [version2Schema, version1Schema])

type Contents = z.infer<typeof version2Schema>
type PictureEntry = Contents['pictures'][number]

export type Backup = Pick<Contents, 'createdAt' | 'wardrobes' | 'items' | 'worn'> & {
  pictures: Pictures
}

export const lastBackupQuery = queryOptions({
  queryKey: ['last-backup'],
  queryFn: () => localStorage.getItem(LAST_BACKUP),
})

export const createBackupMutation = mutationOptions({
  mutationFn: async (createdAt: string) => createBackup(await connect(), createdAt),
  onSuccess: (_file, createdAt, _context, { client }) => {
    localStorage.setItem(LAST_BACKUP, createdAt)

    return client.invalidateQueries({ queryKey: lastBackupQuery.queryKey })
  },
})

export const restoreBackupMutation = mutationOptions({
  mutationFn: async (backup: Backup) => restoreBackup(await connect(), backup),
  onSuccess: (_result, _backup, _context, { client }) =>
    Promise.all([refreshAll(client), refreshWorn(client)]),
})

export async function createBackup(database: AppDatabase, createdAt: string): Promise<Blob> {
  const [items, wardrobes, worn] = await Promise.all([
    readItems(database),
    readWardrobes(database),
    readWorn(database),
  ])
  const pictures = await Promise.all(
    items.flatMap((item) =>
      imageIdsOf(item).map(async (id) => {
        const picture = await database.get('images', id)
        // Without it the backup could not be restored.
        if (!picture) throw new LostPictureError(item)

        return packPicture(id, picture)
      }),
    ),
  )

  const contents: Contents = {
    version: 2,
    createdAt,
    wardrobes,
    items,
    worn,
    pictures: pictures.map(({ entry }) => entry),
  }
  const files = Object.fromEntries(pictures.map(({ entry, bytes }) => [fileOf(entry), bytes]))
  files[CONTENTS_FILE] = strToU8(JSON.stringify(contents, undefined, 2))

  // Pictures are compressed already, so the zip only holds them together.
  return new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' })
}

async function packPicture(id: ImageId, picture: Blob) {
  if (!isPictureType(picture.type)) throw new Error(`Image ${id} has the type ${picture.type}.`)
  const entry: PictureEntry = { id, type: picture.type }

  return { entry, bytes: await picture.bytes() }
}

/**
 * Reads all of a backup before anything is written.
 *
 * @returns nothing when any part of it is missing, damaged or too large.
 */
export async function readBackup(file: Blob): Promise<Backup | undefined> {
  const files = await readZip(file)
  const contents = contentsSchema.safeParse(readJson(files, CONTENTS_FILE))
  if (!files || !contents.success) return undefined

  const { createdAt, wardrobes, items, pictures: entries } = contents.data
  const worn = contents.data.version === 1 ? [] : contents.data.worn
  const pictures = new Map<ImageId, Blob>()
  for (const entry of entries) {
    const bytes = files.get(fileOf(entry))
    if (bytes) pictures.set(entry.id, new Blob([bytes], { type: entry.type }))
  }

  const hasEveryPicture = items.flatMap(imageIdsOf).every((id) => pictures.has(id))
  const hasEveryWardrobe = items.every((item) => wardrobes.some(({ id }) => id === item.wardrobeId))

  return hasEveryPicture && hasEveryWardrobe
    ? { createdAt, wardrobes, items, worn, pictures }
    : undefined
}

/** Replaces all wardrobes, clothes and the history, or leaves everything as it was. */
export async function restoreBackup(
  database: AppDatabase,
  { wardrobes, items, worn, pictures }: Backup,
): Promise<void> {
  const transaction = database.transaction(['wardrobes', 'items', 'images', 'worn'], 'readwrite')
  const wardrobeStore = transaction.objectStore('wardrobes')
  const itemStore = transaction.objectStore('items')
  const imageStore = transaction.objectStore('images')
  const wornStore = transaction.objectStore('worn')

  await Promise.all([
    wardrobeStore.clear(),
    itemStore.clear(),
    imageStore.clear(),
    wornStore.clear(),
    ...wardrobes.map((wardrobe) => wardrobeStore.put(wardrobe)),
    ...items.map((item) => itemStore.put(item)),
    ...worn.map((outfit) => wornStore.put(outfit)),
    ...Array.from(pictures, ([id, picture]) => imageStore.put(picture, id)),
    transaction.done,
  ])
}

const fileOf = ({ id, type }: PictureEntry) => `pictures/${id}.${EXTENSIONS[type]}`
