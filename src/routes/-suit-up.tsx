import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect, useTransition } from 'react'

import { SuitUpButton } from '@/components/bottom-nav.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { prepareSmallImages } from '@/data/items.ts'
import { savePlanMutation } from '@/data/plan.ts'
import { pieceIdsOf } from '@/domain/outfit.ts'
import { lookFor, situationFor, suitUp } from '@/domain/plan.ts'
import { messageFor } from '@/features/outfit/outfit-text.ts'
import { copy } from '@/lib/copy.ts'

import { useDay } from './-use-day.ts'
import { useSpin } from './-use-spin.ts'

/**
 * The middle button. It leads to the outfit of the day, and on Today it makes the first or the next one. While the
 * rails spin, it stops them, so nobody has to wait and nobody skips an outfit unseen.
 */
export function SuitUp() {
  const { day, settledDay } = useDay()
  const { mutate } = useMutation(savePlanMutation)
  const navigate = useNavigate()
  // Only once Today is on the screen: until then, a second tap would replace an outfit nobody saw.
  const isOnToday = useRouterState({
    select: ({ resolvedLocation }) => resolvedLocation?.pathname === '/',
  })
  const [isWorking, startWorking] = useTransition()
  const client = useQueryClient()
  const { items } = day.conditions
  useEffect(() => void prepareSmallImages(client, items), [client, items])
  const look = lookFor(day.plan, day.conditions)
  const { spin, startSpin, stopSpin } = useSpin(look)

  function press() {
    if (!isOnToday) void navigate({ to: '/' })
    if (isWorking || (look && !isOnToday)) return
    if (spin) {
      stopSpin(spin)
      return
    }

    startWorking(async () => {
      // The bow tie moves at once, also when there are many clothes to go through.
      await nextPaint()
      const { plan, conditions } = await settledDay()
      const { plan: next, answer } = suitUp(plan, conditions, Math.random())
      if (answer.kind === 'outfit') {
        // Before the outfit is there, so that it never shows without its rails.
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          startSpin({
            from: plan.suggestions[plan.occasion]?.pieces,
            to: pieceIdsOf(answer.outfit),
          })
        }
        mutate(next)
      }

      const message = messageFor(answer, situationFor(plan, conditions))
      if (message) showToast(message)
    })
  }

  const nextLabel = spin ? copy.nav.stop : copy.nav.again

  return <SuitUpButton label={look && isOnToday ? nextLabel : copy.nav.suitUp} onPress={press} />
}

const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
