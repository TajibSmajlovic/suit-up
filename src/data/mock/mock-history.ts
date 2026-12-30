import type { Occasion } from '@/domain/item.ts'
import type { Part } from '@/domain/moment.ts'
import { dayOn } from '@/lib/days.ts'

import type { MockItem } from './mock-items.ts'

type MockOutfit = Readonly<{
  part: Part
  occasion: Occasion
  names: readonly MockItem['name'][]
}>

/** What the owner of the mock clothes wears in a week. Some days they forget to save it. */
const WEEK: readonly (readonly MockOutfit[])[] = [
  [
    {
      part: 'day',
      occasion: 'work',
      names: ['Black coat', 'Burgundy sweater', 'Light blue shirt', 'Gray trousers', 'Brown shoes'],
    },
  ],
  [
    {
      part: 'day',
      occasion: 'work',
      names: [
        'Black coat',
        'Green half-zip',
        'Blue shirt',
        'Navy chinos',
        'Brown shoes',
        'Wool hat',
      ],
    },
    {
      part: 'night',
      occasion: 'relax',
      names: ['Gray sweatshirt', 'White T-shirt', 'Blue jeans', 'White sneakers'],
    },
  ],
  [],
  [
    {
      part: 'night',
      occasion: 'date',
      names: [
        'Black coat',
        'Light blue shirt',
        'Navy chinos',
        'Brown shoes',
        'Brown belt',
        'Leather watch',
      ],
    },
  ],
  [
    {
      part: 'day',
      occasion: 'work',
      names: ['Burgundy sweater', 'Blue shirt', 'Gray trousers', 'Brown shoes', 'Navy umbrella'],
    },
  ],
  [
    {
      part: 'day',
      occasion: 'relax',
      names: ['Green half-zip', 'White T-shirt', 'Blue jeans', 'White sneakers'],
    },
  ],
  [],
]

const WEEKS = 8

/** Eight weeks of wear, up to yesterday. */
export function mockHistory(now: number) {
  return Array.from({ length: WEEKS * WEEK.length }, (_, index) => {
    const date = new Date(now)
    date.setDate(date.getDate() - index - 1)

    return { day: dayOn(date.getTime()), outfits: WEEK[index % WEEK.length] ?? [] }
  })
}
