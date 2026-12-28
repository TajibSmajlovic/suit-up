import { useQuery, useQueryClient } from '@tanstack/react-query'

import { spinQuery, type Spin } from '@/data/plan.ts'
import { differences } from '@/domain/outfit.ts'
import type { Look } from '@/domain/plan.ts'

/** Suit up starts the rails of Today and can stop them early. Today says when they have stopped. */
export function useSpin(look: Look | undefined) {
  const client = useQueryClient()
  const { data: started } = useQuery(spinQuery)
  const isForLook = started && look && differences(look.outfit, started.to) === 0

  return {
    /** Nothing when the outfit on the screen is not the one that the rails were started for. */
    spin: isForLook ? started : undefined,
    startSpin: (next: Spin) => client.setQueryData(spinQuery.queryKey, next),
    stopSpin: (stopped: Spin) =>
      client.setQueryData(spinQuery.queryKey, (current) => (current === stopped ? null : current)),
  }
}
