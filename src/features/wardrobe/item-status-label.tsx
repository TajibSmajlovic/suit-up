import { LaundryIcon, StoredIcon } from '@/components/icons.tsx'
import type { ItemStatus } from '@/domain/item.ts'
import { copy } from '@/lib/copy.ts'

/** Clean is the usual state, so it is not mentioned. */
export function ItemStatusLabel({ status }: { status: ItemStatus }) {
  if (status === 'clean') return null

  return (
    <span className="flex items-center gap-1 font-semibold">
      {status === 'laundry' ? <LaundryIcon /> : <StoredIcon />}
      {copy.statuses[status]}
    </span>
  )
}
