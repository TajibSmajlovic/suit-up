import { useMutation } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { BackLink } from '@/components/back-link.tsx'
import { BottomActions } from '@/components/screen.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { moveItemsMutation } from '@/data/wardrobes.ts'
import type { ItemId } from '@/domain/item.ts'
import { toggle, type Wardrobe } from '@/domain/wardrobe.ts'
import { ChoosableWardrobeList } from '@/features/wardrobe/wardrobe-list.tsx'
import { WardrobeOptions } from '@/features/wardrobe/wardrobe-options.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'
import { leaveTo } from '@/lib/leave-to.ts'

import { loadWardrobe, useWardrobe } from '../-use-wardrobe.ts'

export const Route = createFileRoute('/wardrobe/move')({
  loader: loadWardrobe,
  head: () => ({ meta: [{ title: pageTitle(copy.move.title) }] }),
  component: MoveScreen,
})

function MoveScreen() {
  const { wardrobes, chosen: from, items, allItems } = useWardrobe()
  const [chosenIds, setChosenIds] = useState<readonly ItemId[]>([])
  const [asksWhere, setAsksWhere] = useState(false)
  const { mutate, isPending } = useMutation(moveItemsMutation)
  const router = useRouter()

  function moveTo(to: Wardrobe) {
    setAsksWhere(false)
    mutate(
      { itemIds: chosenIds, to: to.id },
      {
        onSuccess: () => {
          leaveTo(router, { to: '/wardrobe' })
          showToast(copy.move.moved(chosenIds.length, to.name), {
            label: copy.undo,
            onPress: () => mutate({ itemIds: chosenIds, to: from.id }),
          })
        },
      },
    )
  }

  return (
    <>
      <BackLink to="/wardrobe">{copy.nav.wardrobe}</BackLink>
      <h1 className="text-title">{copy.move.title}</h1>
      <p className="mt-0.5 text-pretty text-muted-foreground">{copy.move.text(from.name)}</p>
      <ChoosableWardrobeList
        items={items}
        chosen={chosenIds}
        onPress={(id) => setChosenIds(toggle(chosenIds, id) ?? [])}
      />
      <BottomActions>
        <Button
          disabled={chosenIds.length === 0 || isPending}
          className="h-14 w-full"
          onClick={() => setAsksWhere(true)}
        >
          {chosenIds.length === 0 ? copy.move.none : copy.move.choose(chosenIds.length)}
        </Button>
      </BottomActions>
      <Sheet title={copy.move.where} isOpen={asksWhere} onOpenChange={setAsksWhere}>
        <WardrobeOptions
          wardrobes={wardrobes.filter(({ id }) => id !== from.id)}
          items={allItems}
          onPress={moveTo}
        />
      </Sheet>
    </>
  )
}
