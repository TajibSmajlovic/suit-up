import { expect, test } from 'vitest'

import { daysBetween, namePastDay } from './days.ts'

test.each([
  { day: '2026-12-28', name: 'today' },
  { day: '2026-12-27', name: 'yesterday' },
  { day: '2026-12-25', name: 'Friday 25 December' },
  { day: '2025-12-26', name: '26 December 2025' },
])('$day is "$name" on 28 December 2026', ({ day, name }) => {
  expect(namePastDay(day, '2026-12-28')).toBe(name)
})

test('the change to summer time does not shorten a day', () => {
  expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
})
