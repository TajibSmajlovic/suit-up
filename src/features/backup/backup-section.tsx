import { useIsMutating, useMutation, useQuery } from '@tanstack/react-query'

import { Button } from '@/components/ui/button.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { createBackupMutation, lastBackupQuery } from '@/data/backup.ts'
import { isKeptQuery } from '@/data/kept-data.ts'
import { copy } from '@/lib/copy.ts'
import { formatDay } from '@/lib/format-day.ts'
import { saveFile } from '@/lib/save-file.ts'

import { RestoreBackup } from './restore-backup.tsx'

export function BackupSection({ itemCount }: { itemCount: number }) {
  const { data: lastBackup } = useQuery(lastBackupQuery)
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
    <section aria-labelledby="backup">
      <h2 id="backup" className="mt-6 text-section">
        {copy.backup.title}
      </h2>
      <p className="mt-1 text-pretty text-muted-foreground">{copy.backup.text}</p>
      {isKept === false && <p className="mt-3 text-pretty">{copy.backup.notKept}</p>}

      <div className="mt-4 flex flex-wrap gap-3">
        <Button disabled={isBusy || itemCount === 0} onClick={create}>
          {copy.backup.create}
        </Button>
        <RestoreBackup
          itemCount={itemCount}
          onRestored={(count) => showToast(copy.backup.restored(count))}
        />
      </div>

      <p className="mt-3 text-muted-foreground">
        {lastBackup ? copy.backup.last(formatDay(lastBackup)) : copy.backup.none}
      </p>
    </section>
  )
}
