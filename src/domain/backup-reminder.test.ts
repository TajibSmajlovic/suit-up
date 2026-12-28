import { expect, test } from 'vitest'

import { needsBackup } from './backup-reminder.ts'

test.for([
  { itemCount: 9, daysSince: undefined, expected: false },
  { itemCount: 10, daysSince: undefined, expected: true },
  { itemCount: 25, daysSince: 29, expected: false },
  { itemCount: 25, daysSince: 30, expected: true },
  { itemCount: 1, daysSince: 30, expected: true },
  { itemCount: 0, daysSince: 30, expected: false },
])(
  '$itemCount items, $daysSince days after the last backup: $expected',
  ({ expected, ...lastBackup }) => {
    expect(needsBackup(lastBackup)).toBe(expected)
  },
)
