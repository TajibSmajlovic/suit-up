import { deleteDB } from 'idb'
import { afterAll, beforeEach, expect, test } from 'vitest'

import { connect, openDatabase } from '../database.ts'
import { readItems } from '../wardrobe.ts'
import { startMockWardrobe } from './mock-wardrobe.ts'

const testAddress = window.location.href

beforeEach(async () => {
  openTab()
  await Promise.all([deleteDB('klozet'), deleteDB('klozet-mock')])
})

afterAll(() => goTo(testAddress))

test('mock clothes never reach the real wardrobe', async () => {
  await startMockWardrobe()

  expect(await countMockItems()).toBe(20)
  expect(await readItems(await connect())).toEqual([])
})

test('a reload keeps what changed, and a new tab starts fresh', async () => {
  await startMockWardrobe()
  await deleteOneMockItem()

  await startMockWardrobe()
  expect(await countMockItems()).toBe(19)

  openTab()
  await startMockWardrobe()
  expect(await countMockItems()).toBe(20)
})

test('the address chooses the wardrobe to start from', async () => {
  await startMockWardrobe()

  goTo('/wardrobe?mock=empty')
  await startMockWardrobe()
  expect(await countMockItems()).toBe(0)

  goTo('/wardrobe?mock=summer')
  await expect(startMockWardrobe()).rejects.toThrow('Use one of: full, empty, many.')
})

function openTab(): void {
  sessionStorage.clear()
  goTo('/')
}

function goTo(address: string): void {
  window.history.replaceState(undefined, '', address)
}

async function countMockItems(): Promise<number> {
  const database = await openDatabase('klozet-mock')
  const items = await readItems(database)
  database.close()

  return items.length
}

async function deleteOneMockItem(): Promise<void> {
  const database = await openDatabase('klozet-mock')
  const [item] = await readItems(database)
  if (item) await database.delete('items', item.id)
  database.close()
}
