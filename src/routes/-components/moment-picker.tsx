import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'

import { Sheet } from '@/components/ui/sheet.tsx'
import { savePlanMutation } from '@/data/plan.ts'
import { isWornOn } from '@/domain/worn.ts'
import { MomentButton, MomentTiles } from '@/features/weather/moments.tsx'
import { copy } from '@/lib/copy.ts'

import { useDay } from '../-hooks/use-day.ts'

/** Changes which day and which part of it Today is about. */
export function MomentPicker() {
  const [isOpen, setIsOpen] = useState(false)
  const { mutate: savePlan } = useMutation(savePlanMutation)
  const {
    day: { moment, ahead },
    worn,
  } = useDay()

  return (
    <>
      <MomentButton moment={moment} onPress={() => setIsOpen(true)} />
      <Sheet title={copy.moments.title} isOpen={isOpen} onOpenChange={setIsOpen}>
        <MomentTiles
          ahead={ahead}
          chosen={moment}
          isWorn={({ moment: other, look }) => look !== undefined && isWornOn(other, look, worn)}
          onChoose={({ plan }) => {
            setIsOpen(false)
            savePlan(plan)
          }}
        />
      </Sheet>
    </>
  )
}
