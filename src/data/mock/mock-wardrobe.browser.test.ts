import { expect, test } from 'vitest'

import { connect, openDatabase } from '../database.ts'
import { readItems } from '../items.ts'
import { startMockWardrobe } from './mock-wardrobe.ts'

test('mock clothes never reach the real wardrobe', async () => {
  await startMockWardrobe()

  const mock = await openDatabase('suitup-mock')
  expect(await readItems(mock)).toHaveLength(30)
  mock.close()
  expect(await readItems(await connect())).toEqual([])
})
