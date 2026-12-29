import { LockIcon } from '@/components/icons.tsx'
import { copy } from '@/lib/copy.ts'

export function LockBadge() {
  return (
    <span className="absolute top-0 right-2 grid size-7 place-items-center rounded-full bg-primary text-primary-foreground">
      <LockIcon />
      <span className="sr-only">{copy.outfit.locked}</span>
    </span>
  )
}
