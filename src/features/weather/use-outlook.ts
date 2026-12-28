import { useQuery, useSuspenseQuery } from '@tanstack/react-query'

import { forecastQuery } from '@/data/forecast.ts'
import { hoursOutsideQuery } from '@/data/hours-outside.ts'
import { outlookFor } from '@/domain/forecast.ts'
import type { Place } from '@/domain/place.ts'
import { useNow } from '@/lib/use-now.ts'

/** The weather at a place in the hours outside, as far as it is known, and how the last request went. */
export function useOutlook(place: Place) {
  const forecast = useQuery(forecastQuery(place))
  const { data: hours } = useSuspenseQuery(hoursOutsideQuery)
  const now = useNow()

  return {
    outlook: forecast.data && outlookFor(forecast.data, hours, now),
    receivedAt: forecast.dataUpdatedAt,
    isFetching: forecast.isFetching,
    hasFailed: forecast.isError,
    refetch: forecast.refetch,
  }
}
