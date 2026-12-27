import { expect, test } from 'vitest'

import { findStalePlans } from '../../scripts/lib/plans.ts'

const NOW = new Date('2027-01-20')

test.for([
  { text: 'Last updated: 2027-01-10\n- [ ] Import', expected: [] },
  {
    text: 'Last updated: 2027-01-01\n- [ ] Import',
    expected: ['v1.md was last updated 19 days ago. Update it, finish it or drop it.'],
  },
  {
    text: 'Last updated: 2027-01-10\n- [x] Import',
    expected: ['v1.md has no open steps. Move it to docs/plans/completed/.'],
  },
  {
    text: '- [ ] Import',
    expected: ['v1.md has no line `Last updated: YYYY-MM-DD`. Add it.'],
  },
])('a plan with "$text" reports $expected', ({ text, expected }) => {
  expect(findStalePlans([{ file: 'v1.md', text }], NOW)).toEqual(expected)
})
