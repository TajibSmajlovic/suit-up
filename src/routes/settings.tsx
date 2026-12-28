import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { hoursOutsideQuery } from '@/data/hours-outside.ts'
import { itemsQuery } from '@/data/items.ts'
import { BackupSection } from '@/features/backup/backup-section.tsx'
import { HoursSection } from '@/features/weather/hours-section.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/settings')({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(itemsQuery),
      queryClient.ensureQueryData(hoursOutsideQuery),
    ]),
  head: () => ({ meta: [{ title: pageTitle(copy.settings.title) }] }),
  component: SettingsScreen,
})

function SettingsScreen() {
  const { data: items } = useSuspenseQuery(itemsQuery)

  return (
    <>
      <BackLink to="/">{copy.nav.today}</BackLink>
      <h1 className="text-title">{copy.settings.title}</h1>
      <HoursSection />
      <BackupSection itemCount={items.length} />
    </>
  )
}
