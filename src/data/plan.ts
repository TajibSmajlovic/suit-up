import { mutationOptions, queryOptions } from '@tanstack/react-query'

import type { PieceIds } from '@/domain/outfit.ts'
import { EMPTY_PLAN, planSchema, type Plan } from '@/domain/plan.ts'

import { readSaved } from './read-saved.ts'

/** It is worth one day, so it stays on this phone and does not travel with a backup. */
const PLAN = 'suitup-plan'

export const planQuery = queryOptions({
  queryKey: ['plan'],
  queryFn: () => readSaved(PLAN, planSchema) ?? EMPTY_PLAN,
})

/** The rails that bring a new outfit, from the one before it. */
type Spin = Readonly<{ from: PieceIds | undefined; to: PieceIds }>

/** `starting` while the outfit is being chosen: the pieces of the last one go back to their rails, and wait there. */
export type SpinStep = 'starting' | Spin

/** Only in memory: after a reload, the outfit is simply there. */
export const spinQuery = queryOptions({
  queryKey: ['spin'],
  queryFn: (): SpinStep | null => null,
  gcTime: Infinity,
})

export const savePlanMutation = mutationOptions({
  mutationFn: async (plan: Plan) => localStorage.setItem(PLAN, JSON.stringify(plan)),
  // At once, so that the next tap already works with it.
  onMutate: (plan, { client }) => client.setQueryData(planQuery.queryKey, plan),
})
