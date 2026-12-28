import { useMutation, useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'

import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import {
  createBackupMutation,
  lastBackupQuery,
  readBackup,
  restoreBackupMutation,
  type Backup,
} from '@/data/backup.ts'
import { copy } from '@/lib/copy.ts'
import { formatDay } from '@/lib/format-day.ts'
import { saveFile } from '@/lib/save-file.ts'

export function BackupSection({ itemCount }: { itemCount: number }) {
  const { data: lastBackup } = useQuery(lastBackupQuery)
  const creating = useMutation(createBackupMutation)
  const restoring = useMutation(restoreBackupMutation)
  const fileInput = useRef<HTMLInputElement>(null)
  const [isUnreadable, setIsUnreadable] = useState(false)
  const [waiting, setWaiting] = useState<Backup>()
  const isBusy = creating.isPending || restoring.isPending

  function create() {
    const now = new Date()
    creating.mutate(now.toISOString(), {
      onSuccess: (file) => saveFile(file, `suitup-backup-${now.toLocaleDateString('sv')}.zip`),
    })
  }

  async function open(file: File | undefined) {
    if (!file) return

    const backup = await readBackup(file)
    setIsUnreadable(!backup)
    if (!backup) return

    if (itemCount === 0) restore(backup)
    else setWaiting(backup)
  }

  function restore(backup: Backup) {
    setWaiting(undefined)
    restoring.mutate(backup, {
      onSuccess: () => showToast(copy.backup.restored(backup.items.length)),
    })
  }

  return (
    <section aria-labelledby="backup">
      <h2 id="backup" className="mt-6 text-section">
        {copy.backup.title}
      </h2>
      <p className="mt-1 text-pretty text-muted-foreground">{copy.backup.text}</p>

      <div className="mt-4 flex flex-wrap gap-3">
        <Button disabled={isBusy || itemCount === 0} onClick={create}>
          {copy.backup.create}
        </Button>
        <Button variant="secondary" disabled={isBusy} onClick={() => fileInput.current?.click()}>
          {copy.backup.restore}
        </Button>
      </div>
      <input
        ref={fileInput}
        type="file"
        accept=".zip,application/zip"
        aria-label={copy.backup.restore}
        hidden
        onChange={(event) => {
          void open(event.target.files?.[0])
          // Choosing the same file again has to count as a change.
          event.target.value = ''
        }}
      />

      <p className="mt-3 text-muted-foreground">
        {lastBackup ? copy.backup.last(formatDay(lastBackup)) : copy.backup.none}
      </p>
      {isUnreadable && (
        <p role="alert" className="mt-3 text-pretty">
          {copy.backup.unreadable}
        </p>
      )}

      {waiting && (
        <Sheet
          title={copy.backup.replace.title}
          text={copy.backup.replace.text(
            itemCount,
            formatDay(waiting.createdAt),
            waiting.items.length,
          )}
          isOpen
          onOpenChange={() => setWaiting(undefined)}
        >
          <div className="flex flex-col gap-3">
            <Button onClick={() => setWaiting(undefined)}>{copy.backup.replace.cancel}</Button>
            <Button variant="secondary" onClick={() => restore(waiting)}>
              {copy.backup.replace.confirm}
            </Button>
          </div>
        </Sheet>
      )}
    </section>
  )
}
