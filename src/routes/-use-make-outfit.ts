import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTransition } from 'react'

import { showToast } from '@/components/ui/toaster.tsx'
import { savePlanMutation, spinQuery, type SpinStep } from '@/data/plan.ts'
import type { Day } from '@/domain/day.ts'
import type { Occasion } from '@/domain/item.ts'
import { pieceIdsOf } from '@/domain/outfit.ts'
import type { Plan } from '@/domain/plan.ts'
import type { Answer } from '@/domain/suggest.ts'
import { clothesPassing, piecesOnRails } from '@/features/outfit/stage.ts'

import { useDay } from './-use-day.ts'

/** What the screen does not say by itself comes as a message. */
type Made = Readonly<{ plan: Plan; answer: Answer; message: string | undefined }>

/** Makes an outfit for the day once its forecast is known, and starts the rails that bring it. */
export function useMakeOutfit() {
  const { settledDay } = useDay()
  const { mutate: savePlan } = useMutation(savePlanMutation)
  const client = useQueryClient()
  const [isWorking, startWorking] = useTransition()

  function makeOutfit(make: (day: Day) => Made) {
    if (isWorking) return
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const setSpin = (step: SpinStep | null) => {
      if (!isCalm) client.setQueryData(spinQuery.queryKey, step)
    }

    startWorking(async () => {
      setSpin('starting')
      // Everything moves at once, also when there are many clothes to go through.
      await nextPaint()
      const cleared = piecesOnRails()
      try {
        const settled = await settledDay()
        const { plan, answer, message } = make(settled)
        await cleared
        // Before the outfit is there, so that it never shows without its rails.
        setSpin(spinTo(answer, settled.plan, plan.occasion))
        if (plan !== settled.plan) savePlan(plan)
        if (message) showToast(message)
      } catch (error) {
        setSpin(null)
        throw error
      }
    })
  }

  return { makeOutfit }
}

function spinTo(answer: Answer, before: Plan, occasion: Occasion): SpinStep | null {
  if (answer.kind !== 'outfit') return null

  return {
    from: before.suggestions[occasion]?.pieces,
    passing: clothesPassing(),
    to: pieceIdsOf(answer.outfit),
  }
}

const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
