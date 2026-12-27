import { Link } from '@tanstack/react-router'

import { SlidersIcon, SmallCloseIcon } from '@/components/icons.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { OCCASIONS } from '@/domain/item.ts'
import { toggle, type WardrobeFilters } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

type FiltersProps = { filters: WardrobeFilters }

/** Leads to the filters, and says how many are on. The occasion is not counted: it is always in sight. */
export function FiltersLink({ filters }: FiltersProps) {
  const count = (filters.colors?.length ?? 0) + (filters.statuses?.length ?? 0)

  return (
    <Link
      to="/wardrobe/filters"
      search={filters}
      aria-label={copy.filters.open(count)}
      className={buttonVariants({
        variant: 'ghost',
        size: 'icon',
        className: 'relative -mt-1.5 -mr-3',
      })}
    >
      <SlidersIcon />
      {count > 0 && (
        <span className="absolute top-0 right-0 grid size-5 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {count}
        </span>
      )}
    </Link>
  )
}

export function OccasionTabs({ filters }: FiltersProps) {
  return (
    <nav aria-label={copy.filters.occasion} className="mt-1.5 -mb-3 flex gap-3">
      {[undefined, ...OCCASIONS].map((occasion) => (
        <Link
          key={occasion ?? 'every'}
          to="/wardrobe"
          search={{ ...filters, occasion }}
          replace
          activeOptions={{ exact: true }}
          className="flex h-12 min-w-12 press items-center text-muted-foreground aria-[current=page]:font-bold aria-[current=page]:text-foreground"
        >
          <span className="border-b-2 border-transparent py-1 in-aria-[current=page]:border-foreground">
            {occasion ? copy.occasions[occasion] : copy.filters.everyOccasion}
          </span>
        </Link>
      ))}
    </nav>
  )
}

/** The colors and statuses that are on. A tap on one takes it away. */
export function ActiveFilters({ filters }: FiltersProps) {
  const { colors = [], statuses = [] } = filters
  const active = [
    ...colors.map((color) => ({
      name: copy.colors[color],
      without: { ...filters, colors: toggle(colors, color) },
    })),
    ...statuses.map((status) => ({
      name: copy.statuses[status],
      without: { ...filters, statuses: toggle(statuses, status) },
    })),
  ]
  if (active.length === 0) return null

  return (
    <ul className="mt-4 flex flex-wrap gap-x-2 gap-y-3">
      {active.map(({ name, without }) => (
        <li key={name}>
          <Link
            to="/wardrobe"
            search={without}
            replace
            aria-label={copy.filters.remove(name)}
            className={buttonVariants({
              variant: 'secondary',
              className:
                'relative h-9 gap-1.5 pr-3 pl-3.5 text-sm before:absolute before:inset-x-0 before:-inset-y-1.5',
            })}
          >
            {name}
            <SmallCloseIcon />
          </Link>
        </li>
      ))}
    </ul>
  )
}
