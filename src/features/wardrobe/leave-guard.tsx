import { useBlocker } from '@tanstack/react-router'

import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { copy } from '@/lib/copy.ts'

/** Asks before what was entered is lost, because nothing can bring it back. */
export function LeaveGuard({ hasChanges }: { hasChanges: boolean }) {
  const { status, proceed, reset } = useBlocker({
    shouldBlockFn: () => hasChanges,
    enableBeforeUnload: () => hasChanges,
    withResolver: true,
  })

  return (
    <Sheet
      title={copy.itemForm.leave.title}
      text={copy.itemForm.leave.text}
      isOpen={status === 'blocked'}
      onOpenChange={() => reset?.()}
    >
      <div className="flex flex-col gap-3">
        <Button onClick={reset}>{copy.itemForm.leave.cancel}</Button>
        <Button variant="secondary" onClick={proceed}>
          {copy.itemForm.leave.confirm}
        </Button>
      </div>
    </Sheet>
  )
}
