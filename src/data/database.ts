import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

import type { Item } from '@/domain/item.ts'

const DATABASE_NAME = 'klozet'

/** Raise this together with a new step in `upgrade`. See docs/engineering/data-safety.md. */
const DATABASE_VERSION = 1

interface KlozetSchema extends DBSchema {
  /** Readers still parse with `itemSchema`: an older app version may have written the record. */
  items: { key: string; value: Item }
  images: { key: string; value: Blob }
}

export type KlozetDatabase = IDBPDatabase<KlozetSchema>

let connection: Promise<KlozetDatabase> | undefined

/** The app's shared connection. It opens on first use. */
export function connect(): Promise<KlozetDatabase> {
  connection ??= openDatabase(DATABASE_NAME, forgetConnection).catch((error: unknown) => {
    forgetConnection()
    throw error
  })

  return connection
}

function forgetConnection(): void {
  connection = undefined
}

export async function openDatabase(name: string, onClosed?: () => void): Promise<KlozetDatabase> {
  const database = await openDB<KlozetSchema>(name, DATABASE_VERSION, {
    upgrade(upgrading, oldVersion) {
      if (oldVersion < 1) {
        upgrading.createObjectStore('items', { keyPath: 'id' })
        upgrading.createObjectStore('images')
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
