import type { Occasion } from '@/domain/item.ts'
import { dayOn } from '@/lib/days.ts'

import type { MockItem } from './mock-items.ts'

type MockOutfit = Readonly<{ occasion: Occasion; names: readonly MockItem['name'][] }>

/** What the owner of the mock clothes wears in a week. Some days they forget to save it. */
const WEEK: readonly (readonly MockOutfit[])[] = [
  [
    {
      occasion: 'work',
      names: ['Black coat', 'Burgundy sweater', 'Light blue shirt', 'Gray trousers', 'Brown shoes'],
    },
  ],
  [
    {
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
      occasion: 'relax',
      names: ['Gray sweatshirt', 'White T-shirt', 'Blue jeans', 'White sneakers'],
    },
  ],
  [],
  [
    {
      occasion: 'date',
      names: [
        'Black coat',
        'Light blue shirt',
        'Navy chinos',
        'Brown shoes',
        'Brown belt',
        'Steel watch',
      ],
    },
  ],
  [
    {
      occasion: 'work',
      names: ['Burgundy sweater', 'Blue shirt', 'Gray trousers', 'Brown shoes', 'Navy umbrella'],
    },
  ],
  [
    {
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
