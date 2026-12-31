import { createFileRoute } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { Screen } from '@/components/screen.tsx'
import { lastBackupQuery } from '@/data/backup.ts'
import { BackupSection } from '@/features/backup/backup-section.tsx'
import { SavedPreferences } from '@/features/preferences/saved-preferences.tsx'
import { HoursSection } from '@/features/weather/hours-section.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { usePreferences } from './-hooks/use-preferences.ts'
import { useWardrobe } from './-hooks/use-wardrobe.ts'
export const Route = createFileRoute('/settings')({
  loader: ({ context }) => context.queryClient.ensureQueryData(lastBackupQuery),
  head: () => ({ meta: [{ title: pageTitle(copy.settings.title) }] }),
  component: SettingsScreen,
})

function SettingsScreen() {
  const { chosen, allItems: items } = useWardrobe()
  const { save, isPending } = usePreferences()

  return (
    <Screen
      title={copy.settings.title}
      action={<BackLink to="/" />}
      headerClassName="back-header pt-4.5"
    >
      <HoursSection />
      <SavedPreferences wardrobe={chosen} items={items} onChange={save} isPending={isPending} />
      <BackupSection itemCount={items.length} />
    </Screen>
  )
}
