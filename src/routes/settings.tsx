import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { Screen } from '@/components/screen.tsx'
import { lastBackupQuery } from '@/data/backup.ts'
import { itemsQuery } from '@/data/items.ts'
import { BackupSection } from '@/features/backup/backup-section.tsx'
import { HoursSection } from '@/features/weather/hours-section.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/settings')({
  loader: ({ context }) => context.queryClient.ensureQueryData(lastBackupQuery),
  head: () => ({ meta: [{ title: pageTitle(copy.settings.title) }] }),
  component: SettingsScreen,
})

function SettingsScreen() {
  const { data: items } = useSuspenseQuery(itemsQuery)

  return (
    <Screen
      title={copy.settings.title}
      action={<BackLink to="/" />}
      headerClassName="back-header pt-4.5"
    >
      <HoursSection />
      <BackupSection itemCount={items.length} />
    </Screen>
  )
}
