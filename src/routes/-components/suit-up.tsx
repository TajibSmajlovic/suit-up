import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'

import { SuitUpButton } from '@/components/bottom-nav.tsx'
import { prepareSmallImages } from '@/data/items.ts'
import { lookFor, situationFor, suitUp } from '@/domain/plan.ts'
import { messageFor } from '@/features/outfit/outfit-text.ts'
import { copy } from '@/lib/copy.ts'

import { useDay } from '../-hooks/use-day.ts'
import { useMakeOutfit } from '../-hooks/use-make-outfit.ts'
import { useSpin } from '../-hooks/use-spin.ts'

/**
 * The middle button. It leads to the outfit of the day, and on Today it makes the first or the next one. While the
 * rails spin, it stops them, so nobody has to wait and nobody skips an outfit unseen.
 */
export function SuitUp() {
  const { day } = useDay()
  const { makeOutfit } = useMakeOutfit()
  const navigate = useNavigate()
  // Only once Today is on the screen: until then, a second tap would replace an outfit nobody saw.
  const isOnToday = useRouterState({
    select: ({ resolvedLocation }) => resolvedLocation?.pathname === '/',
  })
  const client = useQueryClient()
  const { items } = day.conditions
  useEffect(() => void prepareSmallImages(client, items), [client, items])
  const look = lookFor(day.plan, day.conditions)
  const { spin, stopSpin } = useSpin(look)
  useEffect(() => {
    document.addEventListener('animationend', tugWithRail)

    return () => document.removeEventListener('animationend', tugWithRail)
  }, [])

  function press() {
    if (!isOnToday) void navigate({ to: '/' })
    if (look && !isOnToday) return
    if (spin === 'starting') return
    if (spin) {
      stopSpin(spin)
      return
    }

    makeOutfit(({ plan, conditions }) => {
      const next = suitUp(plan, conditions, Math.random())

      return { ...next, message: messageFor(next.answer, situationFor(plan, conditions)) }
    })
  }

  const busy = spin === 'starting' ? 'waiting' : spin && 'rolling'
  const nextLabel = spin && spin !== 'starting' ? copy.nav.stop : copy.nav.again

  return (
    <SuitUpButton
      label={look && isOnToday ? nextLabel : copy.nav.suitUp}
      busy={busy}
      onPress={press}
    />
  )
}

/** The bow tie answers each piece that has found its place. A rail that was stopped early does not end, so it is silent. */
function tugWithRail({ animationName }: AnimationEvent) {
  if (animationName !== 'spin-rail') return

  for (const wing of document.querySelectorAll('[data-bow-tie] [data-wing]')) {
    wing.animate([{}, { scale: '1.36 0.4', offset: 0.35 }, {}], {
      duration: 120,
      easing: 'ease-out',
    })
  }
}
