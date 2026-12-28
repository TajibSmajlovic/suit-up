import { useQuery, useQueryClient, useSuspenseQuery, type QueryClient } from '@tanstack/react-query'

import { forecastQuery } from '@/data/forecast.ts'
import { hoursOutsideQuery } from '@/data/hours-outside.ts'
import { itemsQuery } from '@/data/items.ts'
import { planQuery } from '@/data/plan.ts'
import { wardrobesQuery } from '@/data/wardrobes.ts'
import { dayFor, type Day } from '@/domain/day.ts'
import { itemsIn } from '@/domain/wardrobe.ts'
import { midnightAfter, useNow } from '@/lib/use-now.ts'

import { loadWardrobe, useWardrobe, type LoaderContext } from './-use-wardrobe.ts'

/** Suit up is on every screen, so this is loaded with the first one. No screen waits for the forecast. */
export async function loadDay({ context }: LoaderContext) {
  await Promise.all([
    loadWardrobe({ context }),
    context.queryClient.ensureQueryData(hoursOutsideQuery),
    context.queryClient.ensureQueryData(planQuery),
  ])
}

/** The day that one gets dressed for, with the open wardrobe. */
export function useDay() {
  const { chosen, items, allItems, wardrobes } = useWardrobe()
  const { data: outside } = useSuspenseQuery(hoursOutsideQuery)
  const { data: saved } = useSuspenseQuery(planQuery)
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
      forecast: request.data,
      outside,
      now,
      midnight: midnightAfter(now),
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
  const [{ chosen }, allItems, saved, outside] = await Promise.all([
    client.ensureQueryData(wardrobesQuery),
    client.ensureQueryData(itemsQuery),
    client.ensureQueryData(planQuery),
    client.ensureQueryData(hoursOutsideQuery),
  ])
  const now = Date.now()

  return dayFor({
    items: itemsIn(chosen, allItems),
    saved,
    forecast: client.getQueryData(forecastQuery(chosen.place).queryKey),
    outside,
    now,
    midnight: midnightAfter(now),
  })
}
