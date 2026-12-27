import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'

import { SettingsIcon } from '@/components/icons.tsx'
import { Screen } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { itemsQuery } from '@/data/wardrobe.ts'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(itemsQuery),
  head: () => ({ meta: [{ title: pageTitle(copy.today.title) }] }),
  component: TodayScreen,
})

function TodayScreen() {
  const { data: items } = useSuspenseQuery(itemsQuery)
  const isEmpty = items.length === 0

  return (
    <Screen title={copy.today.title} action={<SettingsLink />}>
      <p className="mt-0.5 text-muted-foreground">
        {isEmpty ? copy.today.emptyWardrobe : copy.today.notReady}
      </p>
      {isEmpty && (
        <Link to="/add" className={buttonVariants({ className: 'mt-5' })}>
          {copy.wardrobe.empty.action}
        </Link>
      )}
    </Screen>
  )
}

function SettingsLink() {
  return (
    <Link
      to="/settings"
      aria-label={copy.today.openSettings}
      className={buttonVariants({ variant: 'ghost', size: 'icon', className: '-mt-1.5 -mr-3' })}
    >
      <SettingsIcon />
    </Link>
  )
}
