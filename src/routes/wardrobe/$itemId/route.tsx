import { createFileRoute, notFound } from '@tanstack/react-router'
import * as z from 'zod'

import { imageQuery, itemsQuery } from '@/data/items.ts'
import { wardrobesQuery } from '@/data/wardrobes.ts'
import { wardrobeFiltersSchema } from '@/domain/wardrobe.ts'

/** Finds the item for all of its screens. Its drawing is ready before they open, so it can grow into them. */
export const Route = createFileRoute('/wardrobe/$itemId')({
  validateSearch: wardrobeFiltersSchema.extend({
    from: z.enum(['today', 'history']).optional().catch(undefined),
  }),
  loader: async ({ context: { queryClient }, params }) => {
    const items = await queryClient.ensureQueryData(itemsQuery)
    const item = items.find(({ id }) => id === params.itemId)
    if (!item) throw notFound()

    await Promise.all([
      queryClient.ensureQueryData(wardrobesQuery),
      queryClient.ensureQueryData(imageQuery(item.drawingId)),
    ])

    return { item }
  },
})
