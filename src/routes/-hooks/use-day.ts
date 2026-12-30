import { useQuery, useQueryClient, useSuspenseQuery, type QueryClient } from '@tanstack/react-query'

import { forecastQuery } from '@/data/forecast.ts'
import { hoursOutsideQuery } from '@/data/hours-outside.ts'
import { itemsQuery } from '@/data/items.ts'
import { plansQuery } from '@/data/plan.ts'
import { wardrobesQuery } from '@/data/wardrobes.ts'
import { wornQuery } from '@/data/worn.ts'
import { dayFor, type Day } from '@/domain/day.ts'
import { itemsIn } from '@/domain/wardrobe.ts'
import { clockAt } from '@/lib/days.ts'
import { useNow } from '@/lib/use-now.ts'

import { loadWardrobe, useWardrobe, type LoaderContext } from './use-wardrobe.ts'
import { wearUntil } from './use-wear.ts'

/** Suit up is on every screen, so this is loaded with the first one. No screen waits for the forecast. */
export async function loadDay({ context }: LoaderContext) {
  await Promise.all([
    loadWardrobe({ context }),
    context.queryClient.ensureQueryData(hoursOutsideQuery),
    context.queryClient.ensureQueryData(plansQuery),
    context.queryClient.ensureQueryData(wornQuery),
  ])
}

export function useDay() {
  const { chosen, items, allItems, wardrobes } = useWardrobe()
  const { data: outside } = useSuspenseQuery(hoursOutsideQuery)
  const { data: saved } = useSuspenseQuery(plansQuery)
  const { data: worn } = useSuspenseQuery(wornQuery)
  const request = useQuery(forecastQuery(chosen.place))
  const now = useNow()
  const client = useQueryClient()

  return {
    wardrobes,
    chosen,
    allItems,
    day: dayFor({
      items,
      saved,
      worn: wearUntil(now, worn),
      forecast: request.data,
      outside,
      now,
      clock: clockAt(now),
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

  return dayFor({
    items: itemsIn(chosen, allItems),
    saved,
    worn: wearUntil(now, worn),
    forecast: client.getQueryData(forecastQuery(chosen.place).queryKey),
    outside,
    now,
    clock: clockAt(now),
  })
}
