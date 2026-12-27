import { createFileRoute, notFound } from '@tanstack/react-router'

import { imageQuery, itemsQuery } from '@/data/wardrobe.ts'

/** Finds the item for all of its screens. Its drawing is ready before they open, so it can grow into them. */
export const Route = createFileRoute('/wardrobe/$itemId')({
  loader: async ({ context: { queryClient }, params }) => {
    const items = await queryClient.ensureQueryData(itemsQuery)
    const item = items.find(({ id }) => id === params.itemId)
    if (!item) throw notFound()

    await queryClient.ensureQueryData(imageQuery(item.drawingId))

    return { item }
  },
})
