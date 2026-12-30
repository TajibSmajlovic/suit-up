import { mutationOptions, queryOptions } from '@tanstack/react-query'
import { strToU8, zipSync } from 'fflate'
import * as z from 'zod'

import { imageIdSchema, imageIdsOf, itemSchema, type ImageId } from '@/domain/item.ts'
import { MOST_ITEMS } from '@/domain/package.ts'
import { wardrobesSchema } from '@/domain/wardrobe.ts'
import { wornOutfitSchema, type WornOutfit } from '@/domain/worn.ts'

import { connect, type AppDatabase } from './database.ts'
import { LostPictureError, readItems, refreshImages, type Pictures } from './items.ts'
import { askToKeepData } from './kept-data.ts'
import { readWardrobes, refreshAll } from './wardrobes.ts'
import { readWorn, refreshWorn } from './worn.ts'
import { readJson, readZip, type ZipContents } from './zip-file.ts'

const CONTENTS_FILE = 'backup.json'
const CHECKSUMS_FILE = 'checksums.json'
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
 * A backup holds everything exactly as the database does. When a stored shape or the values in it change,
 * this gets another version and still has to read the older ones. Never edit an older version: a file from
 * then may be the only copy left.
 */
const version1Schema = z.strictObject({
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  wardrobes: wardrobesSchema,
  items: z.array(itemSchema).max(MOST_ITEMS),
  pictures: z.array(z.strictObject({ id: imageIdSchema, type: z.enum(pictureTypes) })),
})

const version2Schema = version1Schema.extend({
  version: z.literal(2),
  worn: z.array(wornOutfitSchema.omit({ part: true })),
})

/** Since this version there are checksums beside it. */
const version3Schema = version2Schema.extend({ version: z.literal(3) })

/** Items can have types, colors and a pattern that version 3 does not know. */
const version4Schema = version3Schema.extend({ version: z.literal(4) })

/** Items can have a graphic. */
const version5Schema = version4Schema.extend({ version: z.literal(5) })

/** Items can have a drawing for the figure. */
const version6Schema = version5Schema.extend({ version: z.literal(6) })

/** Jackets and coats can say whether they fit over a blazer. */
const version7Schema = version6Schema.extend({ version: z.literal(7) })

// Layering details are optional. Older backups keep their original items.
const version8Schema = version7Schema.extend({ version: z.literal(8) })

/** The history knows the day from the night. */
const version9Schema = version8Schema.extend({
  version: z.literal(9),
  worn: z.array(wornOutfitSchema),
})

const contentsSchema = z.discriminatedUnion('version', [
  version9Schema,
  version8Schema,
  version7Schema,
  version6Schema,
  version5Schema,
  version4Schema,
  version3Schema,
  version2Schema,
  version1Schema,
])

type Contents = z.infer<typeof version9Schema>
const CURRENT_VERSION: Contents['version'] = 9

/** All that this app can know about a backup from a newer one. */
const newerSchema = z.looseObject({ version: z.int().gt(CURRENT_VERSION) })

type PictureEntry = Contents['pictures'][number]

/** The SHA-256 of every other file in the zip. A zip has sums of its own, but the reader ignores them. */
const checksumsSchema = z.record(z.string(), z.string())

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
  mutationFn: async (backup: Backup) => {
    await restoreBackup(await connect(), backup)
    void askToKeepData()
  },
  onSuccess: (_result, { createdAt }, _context, { client }) => {
    // The phone now has exactly what is in that file.
    localStorage.setItem(LAST_BACKUP, createdAt)

    return Promise.all([
      refreshAll(client),
      refreshWorn(client),
      refreshImages(client),
      client.invalidateQueries({ queryKey: lastBackupQuery.queryKey }),
    ])
  },
})

/** It was made, but it could not be restored. */
export class BrokenBackupError extends Error {}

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
        if (!picture?.size) throw new LostPictureError(item)

        return packPicture(id, picture)
      }),
    ),
  )

  const contents: Contents = {
    version: CURRENT_VERSION,
    createdAt,
    wardrobes,
    items,
    worn,
    pictures: pictures.map(({ entry }) => entry),
  }
  const files = Object.fromEntries(pictures.map(({ entry, bytes }) => [fileOf(entry), bytes]))
  files[CONTENTS_FILE] = strToU8(JSON.stringify(contents, undefined, 2))
  files[CHECKSUMS_FILE] = strToU8(JSON.stringify(await checksumsOf(files), undefined, 2))

  // Pictures are compressed already, so the zip only holds them together.
  const file = new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' })
  // Now there is still something to make another one from.
  if (!(await readBackup(file))) throw new BrokenBackupError('The backup cannot be read back.')

  return file
}

async function checksumsOf(files: Readonly<Record<string, Uint8Array<ArrayBuffer>>>) {
  const entries = Object.entries(files).map(
    async ([name, bytes]) => [name, await checksumOf(bytes)] as const,
  )

  return Object.fromEntries(await Promise.all(entries))
}

async function checksumOf(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))

  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function packPicture(id: ImageId, picture: Blob) {
  if (!isPictureType(picture.type)) throw new Error(`Image ${id} has the type ${picture.type}.`)
  const entry: PictureEntry = { id, type: picture.type }

  return { entry, bytes: await picture.bytes() }
}

/**
 * Reads all of a backup before anything is written.
 *
 * @returns `newer` when only a newer version of the app can read it, and nothing when any part of it is
 *   missing, damaged or too large.
 */
export async function readBackup(file: Blob): Promise<Backup | 'newer' | undefined> {
  const files = await readZip(file)
  const json = readJson(files, CONTENTS_FILE)
  if (newerSchema.safeParse(json).success) return 'newer'

  const contents = contentsSchema.safeParse(json)
  if (!files || !contents.success) return undefined

  const { version, createdAt, wardrobes, items, pictures: entries } = contents.data
  const isOlder = version < 3 && !files.has(CHECKSUMS_FILE)
  if (!isOlder && !(await matchesChecksums(files))) return undefined

  const worn = wornIn(contents.data)
  const pictures = new Map<ImageId, Blob>()
  for (const entry of entries) {
    const bytes = files.get(fileOf(entry))
    if (bytes?.length) pictures.set(entry.id, new Blob([bytes], { type: entry.type }))
  }
  const backup = { createdAt, wardrobes, items, worn, pictures }

  return isWhole(backup) ? backup : undefined
}

/** Until version 9, every outfit was for the day. */
function wornIn(contents: z.infer<typeof contentsSchema>): WornOutfit[] {
  if (contents.version === 1) return []
  if (contents.version === 9) return contents.worn

  return contents.worn.map((outfit) => ({ ...outfit, part: 'day' }))
}

async function matchesChecksums(files: ZipContents): Promise<boolean> {
  const checksums = checksumsSchema.safeParse(readJson(files, CHECKSUMS_FILE)).data
  if (!checksums) return false

  const matches = Object.entries(checksums).map(async ([name, checksum]) => {
    const bytes = files.get(name)

    return bytes !== undefined && (await checksumOf(bytes)) === checksum
  })

  return (await Promise.all(matches)).every(Boolean)
}

const isUnique = (ids: readonly string[]) => new Set(ids).size === ids.length

/** Everything that an item points to is there, and nothing would take the place of something else. */
function isWhole({ wardrobes, items, worn, pictures }: Backup): boolean {
  const imageIds = items.flatMap(imageIdsOf)
  const wardrobeIds = wardrobes.map(({ id }) => id)

  return (
    imageIds.every((id) => pictures.has(id)) &&
    items.every(({ wardrobeId }) => wardrobeIds.includes(wardrobeId)) &&
    isUnique(imageIds) &&
    isUnique(wardrobeIds) &&
    isUnique(items.map(({ id }) => id)) &&
    isUnique(worn.map(({ day, part, occasion }) => `${day} ${part} ${occasion}`))
  )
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
