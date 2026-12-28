import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import * as z from 'zod'

import { placeSchema, type Place } from '@/domain/place.ts'

import { askOpenMeteo, PLACES_ADDRESS } from './open-meteo.ts'

/** Open-Meteo finds nothing by a single letter. */
const SHORTEST_NAME = 2
const TYPING_PAUSE = 300

export type FoundPlace = {
  id: number
  place: Place
  /** Such as `Styria, Austria`. It tells apart places with the same name. */
  region: string
}

/** Places whose name starts like this, for a field that is being typed in. */
export function placesQuery(name: string) {
  return queryOptions({
    queryKey: ['places', name],
    queryFn: async ({ signal }) => {
      await new Promise((resolve) => setTimeout(resolve, TYPING_PAUSE))
      signal.throwIfAborted()

      return searchPlaces(name, signal)
    },
    enabled: name.length >= SHORTEST_NAME,
    placeholderData: keepPreviousData,
  })
}

/** Nothing found means no `results` at all. */
const answerSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        admin1: z.string().optional(),
        country: z.string().optional(),
      }),
    )
    .default([]),
})

async function searchPlaces(name: string, signal: AbortSignal): Promise<FoundPlace[]> {
  const { results } = answerSchema.parse(
    await askOpenMeteo(PLACES_ADDRESS, { name, count: '6' }, signal),
  )

  return results.map(({ id, admin1, country, ...place }) => ({
    id,
    place: placeSchema.parse(place),
    region: [admin1, country].filter(Boolean).join(', '),
  }))
}

/**
 * Asks the phone where it is. The phone asks the owner the first time.
 *
 * @returns nothing when it may not say, or does not know.
 */
export function findThisPlace(): Promise<Place | undefined> {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => resolve(placeSchema.parse({ latitude, longitude })),
      () => resolve(undefined),
      { timeout: 15_000, maximumAge: 600_000 },
    )
  })
}
