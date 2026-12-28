import { useQuery, useSuspenseQuery } from '@tanstack/react-query'

import { forecastQuery } from '@/data/forecast.ts'
import { hoursOutsideQuery } from '@/data/hours-outside.ts'
import { planQuery } from '@/data/plan.ts'
import { dayFor, type Day } from '@/domain/day.ts'
import type { Forecast } from '@/domain/forecast.ts'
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

  const dayWith = (forecast: Forecast | undefined) =>
    dayFor({ items, saved, forecast, outside, now, midnight: midnightAfter(now) })
  const day = dayWith(request.data)

  return {
    wardrobes,
    chosen,
    allItems,
    day,
    request: {
      receivedAt: request.dataUpdatedAt,
      isFetching: request.isFetching,
      hasFailed: request.isError,
      retry: () => void request.refetch(),
    },
    /** The day once the first forecast is here or has failed. */
    settledDay: async (): Promise<Day> => {
      if (request.data || !request.isFetching) return day
      const { data } = await request.refetch({ cancelRefetch: false })

      return dayWith(data)
    },
  }
}
