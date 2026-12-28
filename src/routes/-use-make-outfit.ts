import { useMutation } from '@tanstack/react-query'
import { useTransition } from 'react'

import { showToast } from '@/components/ui/toaster.tsx'
import { savePlanMutation } from '@/data/plan.ts'
import type { Day } from '@/domain/day.ts'
import { pieceIdsOf } from '@/domain/outfit.ts'
import { lookFor, type Plan } from '@/domain/plan.ts'
import type { Answer } from '@/domain/suggest.ts'

import { useDay } from './-use-day.ts'
import { useSpin } from './-use-spin.ts'

/** What the screen does not say by itself comes as a message. */
type Made = Readonly<{ plan: Plan; answer: Answer; message: string | undefined }>

/** Makes an outfit for the day once its forecast is known, and starts the rails that bring it. */
export function useMakeOutfit() {
  const { day, settledDay } = useDay()
  const { mutate: savePlan } = useMutation(savePlanMutation)
  const { startSpin } = useSpin(lookFor(day.plan, day.conditions))
  const [isWorking, startWorking] = useTransition()

  function makeOutfit(make: (day: Day) => Made) {
    if (isWorking) return

    startWorking(async () => {
      // The pressed button moves at once, also when there are many clothes to go through.
      await nextPaint()
      const settled = await settledDay()
      const { plan, answer, message } = make(settled)
      // Before the outfit is there, so that it never shows without its rails.
      if (
        answer.kind === 'outfit' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        startSpin({
          from: settled.plan.suggestions[plan.occasion]?.pieces,
          to: pieceIdsOf(answer.outfit),
        })
      }
      if (plan !== settled.plan) savePlan(plan)
      if (message) showToast(message)
    })
  }

  return { makeOutfit }
}

const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
