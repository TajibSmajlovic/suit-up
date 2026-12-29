import { useSuspenseQuery } from '@tanstack/react-query'

import { wornQuery } from '@/data/worn.ts'
import { wearByItem, type Wear, type WornOutfit } from '@/domain/worn.ts'
import { dayOn, daysBetween } from '@/lib/days.ts'
import { useNow } from '@/lib/use-now.ts'

export function wearUntil(now: number, worn: readonly WornOutfit[]): Wear[] {
  const today = dayOn(now)

  return worn.flatMap(({ day, pieces, accessories }) =>
    day > today ? [] : [{ pieces, accessories, daysAgo: daysBetween(day, today) }],
  )
}

export function useWear() {
  const { data: worn } = useSuspenseQuery(wornQuery)
  const now = useNow()
  const stats = wearByItem(wearUntil(now, worn))

  return { worn, today: dayOn(now), stats }
}
