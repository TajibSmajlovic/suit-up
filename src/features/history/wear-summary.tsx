import { ROTATION } from '@/domain/suggestion-rules.ts'
import type { WearStats } from '@/domain/worn.ts'
import { copy } from '@/lib/copy.ts'
import { nameDaysAgo } from '@/lib/days.ts'

export function WearSummary({ stats, today }: { stats: WearStats | undefined; today: string }) {
  if (!stats) return copy.item.neverWorn

  return copy.item.lastWorn(nameDaysAgo(stats.lastDaysAgo, today), stats.recent, ROTATION.days)
}
