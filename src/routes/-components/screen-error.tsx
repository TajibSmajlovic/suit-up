import { useRouter } from '@tanstack/react-router'

import { EmptyState } from '@/components/screen.tsx'
import { Button } from '@/components/ui/button.tsx'
import { RestoreBackup } from '@/features/backup/restore-backup.tsx'
import { copy } from '@/lib/copy.ts'

/** Takes the place of a screen that failed. When its data is the reason, only a backup helps. */
export function ScreenError() {
  const { invalidate } = useRouter()
  const tryAgain = () => void invalidate()

  return (
    <>
      <EmptyState
        title={copy.error.title}
        text={copy.error.text}
        action={<Button onClick={tryAgain}>{copy.error.action}</Button>}
      />
      <section
        aria-labelledby="restore"
        className="mt-10 flex flex-col items-center gap-3 text-center"
      >
        <h2 id="restore" className="text-section">
          {copy.error.restore.title}
        </h2>
        <p className="-mt-2 text-pretty text-muted-foreground">{copy.error.restore.text}</p>
        <RestoreBackup variant="secondary" itemCount={undefined} onRestored={tryAgain} />
      </section>
    </>
  )
}
