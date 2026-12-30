import { mutationOptions, queryOptions, type QueryClient } from '@tanstack/react-query'

import type { MainSlot } from '@/domain/item-types.ts'
import type { ItemId } from '@/domain/item.ts'
import type { Moment } from '@/domain/moment.ts'
import type { PieceIds } from '@/domain/outfit.ts'
import { NO_PLANS, plansSchema, withoutPlan, withPlan, type Plan } from '@/domain/plan.ts'
import { clockAt } from '@/lib/days.ts'

import { readSaved } from './read-saved.ts'

/** They are worth two days, so they stay on this phone and do not travel with a backup. */
const PLANS = 'suitup-plan'

export const plansQuery = queryOptions({
  queryKey: ['plans'],
  queryFn: () => readSaved(PLANS, plansSchema) ?? NO_PLANS,
})

/** What is nearest to the middle of a rail, how far to the right of it, and how low the rail is. In px. */
type RailStart = Readonly<{ id: ItemId; shift: number; top: number }>

export type RailStarts = Readonly<Partial<Record<MainSlot, RailStart>>>

/** The rails that bring a new outfit: from the one before it, or from the clothes of the start screen. */
type Spin = Readonly<{ from: PieceIds | undefined; passing: RailStarts; to: PieceIds }>

/** `starting` while the outfit is being chosen: the pieces of the last one go back to their rails, and wait there. */
export type SpinStep = 'starting' | Spin

/** Only in memory: after a reload, the outfit is simply there. */
export const spinQuery = queryOptions({
  queryKey: ['spin'],
  queryFn: (): SpinStep | null => null,
  gcTime: Infinity,
})

/** Today opens with the plan that was saved last. */
export const savePlanMutation = mutationOptions({
  mutationFn: async (_plan: Plan, { client }) => storePlans(client),
  // At once, so that the next tap already works with it.
  onMutate: (plan, { client }) =>
    client.setQueryData(plansQuery.queryKey, (saved = NO_PLANS) =>
      withPlan(saved, plan, clockAt(Date.now())),
    ),
})

export const deletePlanMutation = mutationOptions({
  mutationFn: async (_moment: Moment, { client }) => storePlans(client),
  onMutate: (moment, { client }) =>
    client.setQueryData(plansQuery.queryKey, (saved = NO_PLANS) => withoutPlan(saved, moment)),
})

const storePlans = (client: QueryClient) =>
  localStorage.setItem(PLANS, JSON.stringify(client.getQueryData(plansQuery.queryKey)))
