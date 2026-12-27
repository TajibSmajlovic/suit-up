import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { Screen } from '@/components/screen.tsx'
import { itemsQuery } from '@/data/wardrobe.ts'
import { EmptyWardrobe } from '@/features/wardrobe/empty-wardrobe.tsx'
import { WardrobeList } from '@/features/wardrobe/wardrobe-list.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/wardrobe')({
  loader: ({ context }) => context.queryClient.ensureQueryData(itemsQuery),
  head: () => ({ meta: [{ title: pageTitle(copy.wardrobe.title) }] }),
  component: WardrobeScreen,
})

function WardrobeScreen() {
  const { data: items } = useSuspenseQuery(itemsQuery)

  return (
    <Screen title={copy.wardrobe.title}>
      {items.length === 0 ? <EmptyWardrobe /> : <WardrobeList items={items} />}
    </Screen>
  )
}
