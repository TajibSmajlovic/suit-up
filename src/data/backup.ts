import { mutationOptions, queryOptions } from '@tanstack/react-query'
import { strFromU8, strToU8, unzipSync, zipSync, type Unzipped } from 'fflate'
import * as z from 'zod'

import { imageIdSchema, imageIdsOf, itemSchema, type ImageId } from '@/domain/item.ts'
import { wardrobesSchema } from '@/domain/wardrobe.ts'

import { connect, type AppDatabase } from './database.ts'
import { readImage, readItems, type Pictures } from './items.ts'
import { readWardrobes, refreshAll } from './wardrobes.ts'

/** Far above any real wardrobe, and low enough that a broken file cannot fill the phone's memory. */
const MOST_ITEMS = 2000
const LARGEST_FILE = 20 * 1024 ** 2
const LARGEST_BACKUP = 500 * 1024 ** 2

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

/**
 * A backup holds items exactly as the database does. When their stored shape changes, this gets version
 * 2 and still has to read version 1.
 */
const contentsSchema = z.strictObject({
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  wardrobes: wardrobesSchema,
  items: z.array(itemSchema).max(MOST_ITEMS),
  pictures: z.array(z.strictObject({ id: imageIdSchema, type: z.enum(pictureTypes) })),
})

type Contents = z.infer<typeof contentsSchema>
type PictureEntry = Contents['pictures'][number]

export type Backup = Pick<Contents, 'createdAt' | 'wardrobes' | 'items'> & { pictures: Pictures }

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
  onSuccess: (_result, _backup, _context, { client }) => refreshAll(client),
})

export async function createBackup(database: AppDatabase, createdAt: string): Promise<Blob> {
  const [items, wardrobes] = await Promise.all([readItems(database), readWardrobes(database)])
  const pictures = await Promise.all(
    items.flatMap(imageIdsOf).map(async (id) => packPicture(id, await readImage(database, id))),
  )

  const contents: Contents = {
    version: 1,
    createdAt,
    wardrobes,
    items,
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
  if (file.size > LARGEST_BACKUP) return undefined

  const files = unpack(await file.bytes())
  const contents = contentsSchema.safeParse(files && parseJson(files[CONTENTS_FILE]))
  if (!files || !contents.success) return undefined

  const { createdAt, wardrobes, items, pictures: entries } = contents.data
  const pictures = new Map<ImageId, Blob>()
  for (const entry of entries) {
    const bytes = files[fileOf(entry)]
    if (bytes) pictures.set(entry.id, new Blob([bytes], { type: entry.type }))
  }

  const hasEveryPicture = items.flatMap(imageIdsOf).every((id) => pictures.has(id))
  const hasEveryWardrobe = items.every((item) => wardrobes.some(({ id }) => id === item.wardrobeId))

  return hasEveryPicture && hasEveryWardrobe ? { createdAt, wardrobes, items, pictures } : undefined
}

/** Replaces all wardrobes and clothes, or leaves everything as it was. */
export async function restoreBackup(
  database: AppDatabase,
  { wardrobes, items, pictures }: Backup,
): Promise<void> {
  const transaction = database.transaction(['wardrobes', 'items', 'images'], 'readwrite')
  const wardrobeStore = transaction.objectStore('wardrobes')
  const itemStore = transaction.objectStore('items')
  const imageStore = transaction.objectStore('images')

  await Promise.all([
    wardrobeStore.clear(),
    itemStore.clear(),
    imageStore.clear(),
    ...wardrobes.map((wardrobe) => wardrobeStore.put(wardrobe)),
    ...items.map((item) => itemStore.put(item)),
    ...Array.from(pictures, ([id, picture]) => imageStore.put(picture, id)),
    transaction.done,
  ])
}

const fileOf = ({ id, type }: PictureEntry) => `pictures/${id}.${EXTENSIONS[type]}`

function unpack(bytes: Uint8Array<ArrayBuffer>): Unzipped | undefined {
  let unpackedSize = 0
  try {
    return unzipSync(bytes, {
      filter: ({ originalSize }) => {
        unpackedSize += originalSize
        if (originalSize > LARGEST_FILE || unpackedSize > LARGEST_BACKUP) {
          throw new Error('The backup is too large.')
        }

        return true
      },
    })
  } catch {
    return undefined
  }
}

function parseJson(bytes: Uint8Array | undefined): unknown {
  if (!bytes) return undefined
  try {
    return JSON.parse(strFromU8(bytes))
  } catch {
    return undefined
  }
}
