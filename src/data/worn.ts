import { mutationOptions, queryOptions, type QueryClient } from '@tanstack/react-query'
import * as z from 'zod'

import { wornOutfitSchema, type WornOutfit } from '@/domain/worn.ts'

import { connect, type AppDatabase } from './database.ts'

const wornOutfits = z.array(wornOutfitSchema)

export const wornQuery = queryOptions({
  queryKey: ['worn'],
  queryFn: async () => readWorn(await connect()),
})

/** Takes the place of what was saved for the same part of the day and occasion. */
export const saveWornMutation = mutationOptions({
  mutationFn: async (outfit: WornOutfit) => (await connect()).put('worn', outfit),
  onSuccess: (_result, _outfit, _context, { client }) => refreshWorn(client),
})

export const deleteWornMutation = mutationOptions({
  mutationFn: async ({ day, part, occasion }: WornOutfit) =>
    (await connect()).delete('worn', [day, part, occasion]),
  onSuccess: (_result, _outfit, _context, { client }) => refreshWorn(client),
})

export function refreshWorn(client: QueryClient): Promise<void> {
  return client.invalidateQueries({ queryKey: wornQuery.queryKey, refetchType: 'all' })
}

export async function readWorn(database: AppDatabase): Promise<WornOutfit[]> {
  return wornOutfits.parse(await database.getAll('worn'))
}
