import { deleteDB } from 'idb'
import { beforeEach } from 'vitest'

/**
 * Every browser test starts as on a new phone, with nothing stored. The test files take turns in a few
 * browser windows, so without this a test would find what another one has left.
 */
beforeEach(async () => {
  localStorage.clear()
  sessionStorage.clear()

  const databases = await indexedDB.databases()
  await Promise.all(databases.map(({ name = '' }) => deleteDB(name)))
})
