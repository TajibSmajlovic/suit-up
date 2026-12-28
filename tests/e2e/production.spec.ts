import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { MOCK_ITEMS } from '../../src/data/mock/mock-items.ts'

test('the production build has no mock clothes in it', () => {
  const files = readdirSync('dist', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => readFileSync(path.join(entry.parentPath, entry.name), 'utf8'))
  const isShipped = (text: string) => files.some((file) => file.includes(text))

  // The search finds the app's own text, so it cannot pass by looking in the wrong place.
  expect(isShipped('Your wardrobe is empty')).toBe(true)
  expect(MOCK_ITEMS.map(({ name }) => name).filter(isShipped)).toEqual([])
  expect(isShipped('suitup-mock')).toBe(false)
})
