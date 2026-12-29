import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { EmptyState, Screen } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { deleteWornMutation, saveWornMutation, wornQuery } from '@/data/worn.ts'
import { pastDays, type PastOutfit } from '@/domain/worn.ts'
import { HistoryList, type RenderItem } from '@/features/history/history-list.tsx'
import { PastOutfitSheet } from '@/features/history/past-outfit-sheet.tsx'
import { FadedClothes } from '@/features/wardrobe/empty-wardrobe.tsx'
import { ItemDrawing } from '@/features/wardrobe/item-picture.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'
import { dayOn } from '@/lib/days.ts'
import { useNow } from '@/lib/use-now.ts'

import { useWardrobe } from './-hooks/use-wardrobe.ts'

export const Route = createFileRoute('/history')({
  head: () => ({ meta: [{ title: pageTitle(copy.history.title) }] }),
  component: HistoryScreen,
})

function HistoryScreen() {
  const { data: worn } = useSuspenseQuery(wornQuery)
  const { allItems } = useWardrobe()
  const days = pastDays(worn, allItems)

  return (
    <Screen title={copy.history.title}>
      {days.length > 0 ? (
        <History days={days} />
      ) : (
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

const drawItem: RenderItem = (item, className) => <ItemDrawing item={item} className={className} />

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
