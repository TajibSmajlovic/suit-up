import { Link, createFileRoute } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { BottomActions, Screen } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { filterItems, wardrobeFiltersSchema } from '@/domain/wardrobe.ts'
import { FilterChoices } from '@/features/wardrobe/filter-choices.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { useWardrobe } from '../-hooks/use-wardrobe.ts'

export const Route = createFileRoute('/wardrobe/filters')({
  validateSearch: wardrobeFiltersSchema,
  head: () => ({ meta: [{ title: pageTitle(copy.filters.title) }] }),
  component: FiltersScreen,
})

/** The choices are in the address of this screen. Going back drops them, and the main link keeps them. */
function FiltersScreen() {
  const { items } = useWardrobe()
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <Screen
      title={copy.filters.title}
      action={<BackLink to="/wardrobe" />}
      headerClassName="back-header"
    >
      <FilterChoices
        items={items}
        filters={filters}
        onChange={(search) => void navigate({ search, replace: true, resetScroll: false })}
      />
      <BottomActions>
        <Link
          to="/wardrobe"
          search={{ occasion: filters.occasion }}
          replace
          className={buttonVariants({ variant: 'ghost', className: 'px-4.5' })}
        >
          {copy.filters.clear}
        </Link>
        <Link
          to="/wardrobe"
          search={filters}
          replace
          className={buttonVariants({ className: 'grow' })}
        >
          {copy.filters.show(filterItems(items, filters).length)}
        </Link>
      </BottomActions>
    </Screen>
  )
}
