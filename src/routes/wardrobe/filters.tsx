import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { itemsQuery } from '@/data/wardrobe.ts'
import { filterItems, wardrobeFiltersSchema } from '@/domain/wardrobe.ts'
import { FilterChoices } from '@/features/wardrobe/filter-choices.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/wardrobe/filters')({
  validateSearch: wardrobeFiltersSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(itemsQuery),
  head: () => ({ meta: [{ title: pageTitle(copy.filters.title) }] }),
  component: FiltersScreen,
})

/** The choices are in the address of this screen. Going back drops them, and the main link keeps them. */
function FiltersScreen() {
  const { data: items } = useSuspenseQuery(itemsQuery)
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <>
      <BackLink to="/wardrobe">{copy.nav.wardrobe}</BackLink>
      <h1 className="text-title">{copy.filters.title}</h1>
      <FilterChoices
        items={items}
        filters={filters}
        onChange={(search) => void navigate({ search, replace: true, resetScroll: false })}
      />
      <div className="mt-10 flex flex-col gap-1">
        <Link
          to="/wardrobe"
          search={filters}
          replace
          className={buttonVariants({ className: 'h-14' })}
        >
          {copy.filters.show(filterItems(items, filters).length)}
        </Link>
        <Link
          to="/wardrobe"
          search={{ occasion: filters.occasion }}
          replace
          className={buttonVariants({ variant: 'ghost' })}
        >
          {copy.filters.clear}
        </Link>
      </div>
    </>
  )
}
