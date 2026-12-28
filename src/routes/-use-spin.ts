import { useQuery, useQueryClient } from '@tanstack/react-query'

import { spinQuery, type SpinStep } from '@/data/plan.ts'
import { differences } from '@/domain/outfit.ts'
import type { Look } from '@/domain/plan.ts'

/** Suit up starts the rails of Today and can stop them early. Today says when they have stopped. */
export function useSpin(look: Look | undefined) {
  const client = useQueryClient()
  const { data: current } = useQuery(spinQuery)
  const isForLook =
    current === 'starting' || (current && look && differences(look.outfit, current.to) === 0)

  return {
    /** Nothing when the outfit on the screen is not the one that the rails were started for. */
    spin: isForLook ? current : undefined,
    stopSpin: (stopped: SpinStep) =>
      client.setQueryData(spinQuery.queryKey, (step) => (step === stopped ? null : step)),
  }
}
