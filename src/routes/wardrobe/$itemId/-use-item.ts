import { useSuspenseQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'

import { itemsQuery } from '@/data/wardrobe.ts'
import type { Item } from '@/domain/item.ts'

const itemRoute = getRouteApi('/wardrobe/$itemId')

/** The item as it is now. After it is deleted, its screen still shows it until it closes. */
export function useItem(): Item {
  const { item: opened } = itemRoute.useLoaderData()
  const { data: items } = useSuspenseQuery(itemsQuery)

  return items.find(({ id }) => id === opened.id) ?? opened
}
