import { useSuspenseQuery, type QueryClient } from '@tanstack/react-query'

import { itemsQuery } from '@/data/items.ts'
import { wardrobesQuery } from '@/data/wardrobes.ts'
import { itemsIn } from '@/domain/wardrobe.ts'

type LoaderContext = { context: { queryClient: QueryClient } }

/** The loader of every screen that calls `useWardrobe`. */
export async function loadWardrobe({ context: { queryClient } }: LoaderContext) {
  await Promise.all([
    queryClient.ensureQueryData(wardrobesQuery),
    queryClient.ensureQueryData(itemsQuery),
  ])
}

/** The open wardrobe with its items, and everything there is. */
export function useWardrobe() {
  const { wardrobes, chosen } = useSuspenseQuery(wardrobesQuery).data
  const { data: allItems } = useSuspenseQuery(itemsQuery)

  return { wardrobes, chosen, items: itemsIn(chosen, allItems), allItems }
}
