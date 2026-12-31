import { useQuery, useQueryClient, useSuspenseQuery, type QueryClient } from '@tanstack/react-query'
import { createContext, use } from 'react'

import { forecastQuery } from '@/data/forecast.ts'
import { hoursOutsideQuery } from '@/data/hours-outside.ts'
import { itemsQuery } from '@/data/items.ts'
import { plansQuery } from '@/data/plan.ts'
import { wardrobesQuery } from '@/data/wardrobes.ts'
import { wornQuery } from '@/data/worn.ts'
import { dayFor, type Day } from '@/domain/day.ts'
import { itemsIn } from '@/domain/wardrobe.ts'
import type { WornOutfit } from '@/domain/worn.ts'
import { clockAt, daysBetween } from '@/lib/days.ts'
import { useNow } from '@/lib/use-now.ts'

import { loadWardrobe, useWardrobe, type LoaderContext } from './use-wardrobe.ts'

/** Suit up is on every screen, so this is loaded with the first one. No screen waits for the forecast. */
export async function loadDay({ context }: LoaderContext) {
  await Promise.all([
    loadWardrobe({ context }),
    context.queryClient.ensureQueryData(hoursOutsideQuery),
    context.queryClient.ensureQueryData(plansQuery),
    context.queryClient.ensureQueryData(wornQuery),
  ])
}

// Today, the item page and the navigation share one clock and one set of plans.
export const DayContext = createContext<ReturnType<typeof useCurrentDay> | null>(null)

export function useDay() {
  const day = use(DayContext)
  if (!day) throw new Error('The day is only available inside the app shell.')

  return day
}

export function useCurrentDay() {
  const { chosen, items, allItems, wardrobes } = useWardrobe()
  const { data: outside } = useSuspenseQuery(hoursOutsideQuery)
  const { data: saved } = useSuspenseQuery(plansQuery)
  const { data: worn } = useSuspenseQuery(wornQuery)
  const request = useQuery(forecastQuery(chosen.place))
  const now = useNow()
  const clock = clockAt(now)
  const history = wearUntil(clock.today, worn)
  const client = useQueryClient()

  return {
    wardrobes,
    chosen,
    allItems,
    worn,
    history,
    today: clock.today,
    day: dayFor({
      preferences: chosen.preferences,
      items,
      saved,
      worn: history,
      forecast: request.data,
      outside,
      now,
      clock,
    }),
    request: {
      receivedAt: request.dataUpdatedAt,
      isFetching: request.isFetching,
      hasFailed: request.isError,
      retry: () => void request.refetch(),
    },
    /** The day once the first forecast is here or has failed, with what has changed meanwhile. */
    settledDay: async (): Promise<Day> => {
      if (!request.data && request.isFetching) await request.refetch({ cancelRefetch: false })

      return readDay(client)
    },
  }
}

/** The day as it is at this moment, for what goes on after the screen has changed. */
async function readDay(client: QueryClient): Promise<Day> {
  const [{ chosen }, allItems, saved, outside, worn] = await Promise.all([
    client.ensureQueryData(wardrobesQuery),
    client.ensureQueryData(itemsQuery),
    client.ensureQueryData(plansQuery),
    client.ensureQueryData(hoursOutsideQuery),
    client.ensureQueryData(wornQuery),
  ])
  const now = Date.now()
  const clock = clockAt(now)

  return dayFor({
    preferences: chosen.preferences,
    items: itemsIn(chosen, allItems),
    saved,
    worn: wearUntil(clock.today, worn),
    forecast: client.getQueryData(forecastQuery(chosen.place).queryKey),
    outside,
    now,
    clock,
  })
}

function wearUntil(today: string, worn: readonly WornOutfit[]) {
  return worn.flatMap(({ day, part, pieces, accessories }) =>
    day > today ? [] : [{ part, pieces, accessories, daysAgo: daysBetween(day, today) }],
  )
}
