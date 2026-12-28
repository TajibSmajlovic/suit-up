import { mutationOptions, queryOptions } from '@tanstack/react-query'

import { EMPTY_PLAN, planSchema, type Plan } from '@/domain/plan.ts'

/** It is worth one day, so it stays on this phone and does not travel with a backup. */
const PLAN = 'suitup-plan'

export const planQuery = queryOptions({
  queryKey: ['plan'],
  queryFn: (): Plan => {
    const saved: unknown = JSON.parse(localStorage.getItem(PLAN) ?? 'null')

    return planSchema.safeParse(saved).data ?? EMPTY_PLAN
  },
})

export const savePlanMutation = mutationOptions({
  mutationFn: async (plan: Plan) => localStorage.setItem(PLAN, JSON.stringify(plan)),
  // At once, so that the next tap already works with it.
  onMutate: (plan, { client }) => client.setQueryData(planQuery.queryKey, plan),
})
