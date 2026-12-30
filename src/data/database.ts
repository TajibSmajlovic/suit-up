import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

import { wardrobeIdSchema, type Item } from '@/domain/item.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'
import type { WornOutfit } from '@/domain/worn.ts'

/** `pnpm dev:mock` shows made-up clothes. A production build never does. */
export const IS_MOCK = import.meta.env.DEV && import.meta.env.MODE === 'mock'

/** Mock clothes have a database of their own, so they never mix with real ones. */
export const MOCK_DATABASE_NAME = 'suitup-mock'
const DATABASE_NAME = IS_MOCK ? MOCK_DATABASE_NAME : 'suitup'

/** Raise this together with a new step in `upgrade`. See docs/engineering/data-safety.md. */
const DATABASE_VERSION = 3

/** Only its first name. It can be renamed as any other. */
const FIRST_WARDROBE = 'My wardrobe'

interface AppSchema extends DBSchema {
  /** Readers still parse with `itemSchema`: an older app version may have written the record. */
  items: { key: string; value: Item }
  images: { key: string; value: Blob }
  wardrobes: { key: string; value: Wardrobe }
  worn: { key: [day: string, part: string, occasion: string]; value: WornOutfit }
}

export type AppDatabase = IDBPDatabase<AppSchema>

let connection: Promise<AppDatabase> | undefined

/** The app's shared connection. It opens on first use. */
export function connect(): Promise<AppDatabase> {
  connection ??= openDatabase(DATABASE_NAME, forgetConnection).catch((error: unknown) => {
    forgetConnection()
    throw error
  })

  return connection
}

function forgetConnection(): void {
  connection = undefined
}

export async function openDatabase(name: string, onClosed?: () => void): Promise<AppDatabase> {
  const database = await openDB<AppSchema>(name, DATABASE_VERSION, {
    async upgrade(upgrading, oldVersion, _newVersion, transaction) {
      if (oldVersion < 1) {
        upgrading.createObjectStore('items', { keyPath: 'id' })
        upgrading.createObjectStore('images')

        const wardrobes = upgrading.createObjectStore('wardrobes', { keyPath: 'id' })
        const id = wardrobeIdSchema.parse(crypto.randomUUID())
        void wardrobes.add({ id, name: FIRST_WARDROBE })
      }
      if (oldVersion < 2) upgrading.createObjectStore('worn', { keyPath: ['day', 'occasion'] })
      if (oldVersion < 3) {
        // The key of a store cannot change, so another one takes its place. What was worn before counts for the day.
        const outfits = await transaction.objectStore('worn').getAll()
        upgrading.deleteObjectStore('worn')
        const worn = upgrading.createObjectStore('worn', { keyPath: ['day', 'part', 'occasion'] })
        await Promise.all(outfits.map((outfit) => worn.add({ ...outfit, part: 'day' })))
      }
    },
    // A newer version of the app is waiting in another tab, so make room for its upgrade.
    blocking() {
      database.close()
      onClosed?.()
    },
    terminated() {
      onClosed?.()
    },
  })

  return database
}
