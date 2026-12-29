import { useIsMutating, useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'

import { FileInput } from '@/components/file-input.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { readBackup, restoreBackupMutation, type Backup } from '@/data/backup.ts'
import { copy } from '@/lib/copy.ts'
import { formatDay } from '@/lib/format-day.ts'

type RestoreBackupProps = {
  variant: 'secondary' | 'ghost'
  /** What a restore would replace. Nothing when the clothes on the phone cannot be read. */
  itemCount: number | undefined
  onRestored: (itemCount: number) => void
}

/** The message comes below the button, and there the navigation can cover it. */
const scrollIntoSight = (message: HTMLElement | null) =>
  message?.scrollIntoView({ block: 'nearest' })

/** The button and everything after it. It asks first, unless there is surely nothing to lose. */
export function RestoreBackup({ variant, itemCount, onRestored }: RestoreBackupProps) {
  const { mutate } = useMutation(restoreBackupMutation)
  const isBusy = useIsMutating() > 0
  const fileInput = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<'newer' | 'unreadable'>()
  const [waiting, setWaiting] = useState<Backup>()

  function restore(backup: Backup) {
    setWaiting(undefined)
    mutate(backup, { onSuccess: () => onRestored(backup.items.length) })
  }

  async function open(file: File) {
    // The next message is a new one, also when it says the same.
    setProblem(undefined)
    const backup = await readBackup(file)
    if (!backup || backup === 'newer') {
      setProblem(backup ?? 'unreadable')
      return
    }

    if (itemCount === 0) restore(backup)
    else setWaiting(backup)
  }

  return (
    <>
      <Button variant={variant} disabled={isBusy} onClick={() => fileInput.current?.click()}>
        {copy.backup.restore}
      </Button>
      <FileInput
        ref={fileInput}
        label={copy.backup.restore}
        accept=".zip,application/zip"
        onPick={(file) => void open(file)}
      />
      {problem && (
        <p
          ref={scrollIntoSight}
          role="alert"
          className="w-full scroll-mb-[calc(var(--spacing-nav)+env(safe-area-inset-bottom)+1rem)] text-pretty"
        >
          {copy.backup[problem]}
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
    </>
  )
}
