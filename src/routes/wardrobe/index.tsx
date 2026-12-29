import { useMutation } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'

import { EmptyState, Screen } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { chooseWardrobeMutation } from '@/data/wardrobes.ts'
import { filterItems, wardrobeFiltersSchema } from '@/domain/wardrobe.ts'
import { EmptyWardrobe } from '@/features/wardrobe/empty-wardrobe.tsx'
import { ActiveFilters, FiltersLink, OccasionTabs } from '@/features/wardrobe/wardrobe-filters.tsx'
import { WardrobeList } from '@/features/wardrobe/wardrobe-list.tsx'
import { WardrobeSwitch } from '@/features/wardrobe/wardrobe-switch.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { useWardrobe } from '../-hooks/use-wardrobe.ts'
import { useWear } from '../-hooks/use-wear.ts'

export const Route = createFileRoute('/wardrobe/')({
  validateSearch: wardrobeFiltersSchema,
  head: () => ({ meta: [{ title: pageTitle(copy.wardrobe.title) }] }),
  component: WardrobeScreen,
})

function WardrobeScreen() {
  const { wardrobes, chosen, items, allItems } = useWardrobe()
  const { mutate: choose } = useMutation(chooseWardrobeMutation)
  const filters = Route.useSearch()
  const { stats } = useWear()
  const sort = filters.sort && { order: filters.sort, stats }
  const shownItems = filterItems(items, filters)
  const title = (
    <WardrobeSwitch wardrobes={wardrobes} chosen={chosen} items={allItems} onChoose={choose} />
  )

  if (items.length === 0) {
    return (
      <Screen title={title}>
        <EmptyWardrobe />
      </Screen>
    )
  }

  return (
    <Screen title={title} action={<FiltersLink filters={filters} />}>
      <OccasionTabs filters={filters} />
      <ActiveFilters filters={filters} />
      {shownItems.length > 0 ? <WardrobeList items={shownItems} sort={sort} /> : <NoMatch />}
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
