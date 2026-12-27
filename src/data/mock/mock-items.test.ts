import { expect, test } from 'vitest'

import { ITEM_TYPES } from '@/domain/item-types.ts'

import { MOCK_ITEMS } from './mock-items.ts'

test('mock clothes cover every type that has a drawing', () => {
  const mockTypes = new Set<string>(MOCK_ITEMS.map((item) => item.type))
  const missing = Object.keys(ITEM_TYPES).filter((type) => !mockTypes.has(type))

  // Nobody drew these yet. A new type belongs in MOCK_ITEMS, not in this list.
  expect(missing).toEqual(['shorts', 'shoes'])
})

test('mock clothes cover every status', () => {
  const statuses = new Set(MOCK_ITEMS.map((item) => item.status))

  expect([...statuses].toSorted()).toEqual(['clean', 'laundry', 'stored'])
})
