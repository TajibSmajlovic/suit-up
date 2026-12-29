import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { lastBackupQuery } from '@/data/backup.ts'
import { needsBackup } from '@/domain/backup-reminder.ts'
import { copy } from '@/lib/copy.ts'
import { dayOn, daysBetween } from '@/lib/days.ts'
import { useNow } from '@/lib/use-now.ts'

/** Leads to Settings, where a backup is made. It goes away only with a backup. */
export function BackupReminder({ itemCount }: { itemCount: number }) {
  const { data: lastBackup } = useSuspenseQuery(lastBackupQuery)
  const today = dayOn(useNow())
  const daysSince = lastBackup ? daysBetween(dayOn(Date.parse(lastBackup)), today) : undefined
  if (!needsBackup({ itemCount, daysSince })) return null

  return (
    <Link
      to="/settings"
      className="mt-3 flex min-h-12 press items-center justify-between gap-3 rounded-2xl bg-card px-4 py-2"
    >
      <span className="text-pretty">{copy.backup.remind(daysSince)}</span>
      <span className="shrink-0 font-semibold">{copy.backup.create}</span>
    </Link>
  )
}
