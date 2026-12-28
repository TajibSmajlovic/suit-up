import { useMutation } from '@tanstack/react-query'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useTransition } from 'react'

import { SuitUpButton } from '@/components/bottom-nav.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { savePlanMutation } from '@/data/plan.ts'
import { lookFor, situationFor, suitUp } from '@/domain/plan.ts'
import { messageFor } from '@/features/outfit/outfit-text.ts'
import { copy } from '@/lib/copy.ts'

import { useDay } from './-use-day.ts'

/** The middle button. It leads to the outfit of the day, and on Today it makes the first or the next one. */
export function SuitUp() {
  const { day, settledDay } = useDay()
  const { mutate } = useMutation(savePlanMutation)
  const navigate = useNavigate()
  // Only once Today is on the screen: until then, a second tap would replace an outfit nobody saw.
  const isOnToday = useRouterState({
    select: ({ resolvedLocation }) => resolvedLocation?.pathname === '/',
  })
  const [isWorking, startWorking] = useTransition()
  const hasOutfit = lookFor(day.plan, day.conditions) !== undefined

  function press() {
    if (!isOnToday) void navigate({ to: '/' })
    if (isWorking || (hasOutfit && !isOnToday)) return

    startWorking(async () => {
      // The bow tie moves at once, also when there are many clothes to go through.
      await nextPaint()
      const { plan, conditions } = await settledDay()
      const { plan: next, answer } = suitUp(plan, conditions, Math.random())
      if (answer.kind === 'outfit') mutate(next)

      const message = messageFor(answer, situationFor(plan, conditions))
      if (message) showToast(message)
    })
  }

  return (
    <SuitUpButton
      label={hasOutfit && isOnToday ? copy.nav.again : copy.nav.suitUp}
      onPress={press}
    />
  )
}

const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
