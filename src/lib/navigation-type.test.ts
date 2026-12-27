import { expect, test } from 'vitest'

import { navigationType } from './navigation-type.ts'

test.for([
  ['/', '/wardrobe', 'switch'],
  ['/wardrobe', '/', 'switch'],
  ['/', '/settings', 'open'],
  ['/settings', '/', 'close'],
  ['/wardrobe', '/wardrobe/42', 'open'],
  ['/wardrobe/42', '/wardrobe', 'close'],
  ['/wardrobe/42', '/wardrobe/42/edit', 'open'],
  ['/wardrobe/42', '/', 'switch'],
  ['/settings', '/history', 'switch'],
] as const)('from %s to %s is %s', ([from, to, type]) => {
  expect(navigationType(from, to)).toBe(type)
})
