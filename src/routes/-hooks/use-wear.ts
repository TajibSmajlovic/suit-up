import { wearByItem } from '@/domain/worn.ts'

import { useDay } from './use-day.ts'

export function useWear() {
  const { history, today } = useDay()

  return { today, stats: wearByItem(history) }
}
