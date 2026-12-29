import { useIsMutating, useMutation, useQuery, useSuspenseQuery } from '@tanstack/react-query'

import { AttentionIcon, CheckIcon } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { createBackupMutation, lastBackupQuery } from '@/data/backup.ts'
import { isKeptQuery } from '@/data/kept-data.ts'
import { copy } from '@/lib/copy.ts'
import { formatDay } from '@/lib/format-day.ts'
import { saveFile } from '@/lib/save-file.ts'

import { RestoreBackup } from './restore-backup.tsx'

export function BackupSection({ itemCount }: { itemCount: number }) {
  const { data: lastBackup } = useSuspenseQuery(lastBackupQuery)
  const { data: isKept } = useQuery({ ...isKeptQuery, enabled: itemCount > 0 })
  const { mutate } = useMutation(createBackupMutation)
  const isBusy = useIsMutating() > 0

  function create() {
    const now = new Date()
    mutate(now.toISOString(), {
      onSuccess: (file) => {
        saveFile(file, `suitup-backup-${now.toLocaleDateString('sv')}.zip`)
        showToast(copy.backup.created)
      },
    })
  }

  return (
    <section aria-labelledby="backup" className="-mx-2 mt-3 rounded-[28px] bg-card p-5 pb-3">
      <h2 id="backup" className="text-section">
        {copy.backup.title}
      </h2>
      <p className="mt-1 text-pretty text-muted-foreground">
        {isKept === false ? copy.backup.textNotKept : copy.backup.text}
      </p>
      <p className="mt-4 flex items-center gap-2 font-semibold">
        {lastBackup ? (
          <CheckIcon />
        ) : (
          <span className="text-brand">
            <AttentionIcon />
          </span>
        )}
        {lastBackup ? copy.backup.last(formatDay(lastBackup)) : copy.backup.none}
      </p>

      <div className="mt-4 flex flex-col gap-2">
        <Button disabled={isBusy || itemCount === 0} onClick={create}>
          {copy.backup.create}
        </Button>
        <RestoreBackup
          variant="ghost"
          itemCount={itemCount}
          onRestored={(count) => showToast(copy.backup.restored(count))}
        />
      </div>
    </section>
  )
}
