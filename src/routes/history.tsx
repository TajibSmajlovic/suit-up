import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { EmptyState, Screen } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { deletePlanMutation, plansQuery } from '@/data/plan.ts'
import { deleteWornMutation, saveWornMutation, wornQuery } from '@/data/worn.ts'
import { forgottenOn } from '@/domain/plan.ts'
import { pastDays, type PastOutfit } from '@/domain/worn.ts'
import { ForgottenOutfit } from '@/features/history/forgotten-outfit.tsx'
import { HistoryList, type RenderDrawing } from '@/features/history/history-list.tsx'
import { PastOutfitSheet } from '@/features/history/past-outfit-sheet.tsx'
import { FadedClothes } from '@/features/wardrobe/empty-wardrobe.tsx'
import { ItemDrawing } from '@/features/wardrobe/item-picture.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'
import { clockAt, dayOn } from '@/lib/days.ts'
import { useNow } from '@/lib/use-now.ts'

import { useWardrobe } from './-hooks/use-wardrobe.ts'

export const Route = createFileRoute('/history')({
  head: () => ({ meta: [{ title: pageTitle(copy.history.title) }] }),
  component: HistoryScreen,
})

function HistoryScreen() {
  const { data: worn } = useSuspenseQuery(wornQuery)
  const { allItems } = useWardrobe()
  const { data: plans } = useSuspenseQuery(plansQuery)
  const { mutate: save } = useMutation(saveWornMutation)
  const { mutate: deletePlan } = useMutation(deletePlanMutation)
  const { yesterday } = clockAt(useNow())
  const days = pastDays(worn, allItems)
  const forgotten = pastDays(forgottenOn(yesterday, plans, worn), allItems)

  return (
    <Screen title={copy.history.title}>
      {forgotten.flatMap(({ outfits }) =>
        outfits.map((outfit) => (
          <ForgottenOutfit
            key={outfit.worn.part}
            outfit={outfit}
            drawing={drawItem}
            onAnswer={(wasWorn) => {
              // Without its plan, nothing asks again, also when the outfit is removed from the history later.
              const forget = () => deletePlan(outfit.worn)
              if (wasWorn) save(outfit.worn, { onSuccess: forget })
              else forget()
            }}
          />
        )),
      )}
      {days.length > 0 && <History days={days} />}
      {days.length === 0 && forgotten.length === 0 && (
        <EmptyState
          art={<FadedClothes />}
          title={copy.history.empty.title}
          text={copy.history.empty.text}
          action={
            <Link to="/" className={buttonVariants()}>
              {copy.history.empty.action}
            </Link>
          }
        />
      )}
    </Screen>
  )
}

const drawItem: RenderDrawing = (item, className) => (
  <ItemDrawing item={item} className={className} />
)

function History({ days }: { days: ReturnType<typeof pastDays> }) {
  const [opened, setOpened] = useState<PastOutfit>()
  const [isOpen, setIsOpen] = useState(false)
  const { mutate: save } = useMutation(saveWornMutation)
  const { mutate: remove } = useMutation(deleteWornMutation)
  const today = dayOn(useNow())

  return (
    <>
      <HistoryList
        days={days}
        today={today}
        drawing={drawItem}
        onPress={(outfit) => {
          setOpened(outfit)
          setIsOpen(true)
        }}
      />
      {opened && (
        <PastOutfitSheet
          outfit={opened}
          today={today}
          isOpen={isOpen}
          onOpenChange={setIsOpen}
          drawing={drawItem}
          onRemove={() => {
            setIsOpen(false)
            remove(opened.worn, {
              onSuccess: () =>
                showToast(copy.history.removed, {
                  label: copy.undo,
                  onPress: () => save(opened.worn),
                }),
            })
          }}
        />
      )}
    </>
  )
}
