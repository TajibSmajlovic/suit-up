import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'

import { EmptyState, Screen } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { itemsQuery } from '@/data/wardrobe.ts'
import { filterItems, wardrobeFiltersSchema } from '@/domain/wardrobe.ts'
import { EmptyWardrobe } from '@/features/wardrobe/empty-wardrobe.tsx'
import { ActiveFilters, FiltersLink, OccasionTabs } from '@/features/wardrobe/wardrobe-filters.tsx'
import { WardrobeList } from '@/features/wardrobe/wardrobe-list.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/wardrobe/')({
  validateSearch: wardrobeFiltersSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(itemsQuery),
  head: () => ({ meta: [{ title: pageTitle(copy.wardrobe.title) }] }),
  component: WardrobeScreen,
})

function WardrobeScreen() {
  const { data: items } = useSuspenseQuery(itemsQuery)
  const filters = Route.useSearch()
  const shownItems = filterItems(items, filters)

  if (items.length === 0) {
    return (
      <Screen title={copy.wardrobe.title}>
        <EmptyWardrobe />
      </Screen>
    )
  }

  return (
    <Screen title={copy.wardrobe.title} action={<FiltersLink filters={filters} />}>
      <OccasionTabs filters={filters} />
      <ActiveFilters filters={filters} />
      {shownItems.length > 0 ? <WardrobeList items={shownItems} /> : <NoMatch />}
    </Screen>
  )
}

function NoMatch() {
  return (
    <EmptyState
      title={copy.wardrobe.noMatch.title}
      text={copy.wardrobe.noMatch.text}
      action={
        <Link to="/wardrobe" replace className={buttonVariants()}>
          {copy.wardrobe.noMatch.action}
        </Link>
      }
    />
  )
}
