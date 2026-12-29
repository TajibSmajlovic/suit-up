import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { saveItemsMutation } from '@/data/items.ts'
import { wornQuery } from '@/data/worn.ts'
import { withGraphic } from '@/domain/item.ts'
import { hasOutfit, suitUpWith } from '@/domain/plan.ts'
import { lastWornOn } from '@/domain/worn.ts'
import { messageAround } from '@/features/outfit/outfit-text.ts'
import { ItemDetails } from '@/features/wardrobe/item-details.tsx'
import { copy } from '@/lib/copy.ts'
import { dayOn, namePastDay } from '@/lib/days.ts'
import { useNow } from '@/lib/use-now.ts'

import { useMakeOutfit } from '../../-hooks/use-make-outfit.ts'
import { useWardrobe } from '../../-hooks/use-wardrobe.ts'
import { useItem } from './-hooks/use-item.ts'

export const Route = createFileRoute('/wardrobe/$itemId/')({ component: ItemScreen })

function ItemScreen() {
  const item = useItem()
  const { wardrobes, chosen } = useWardrobe()
  const { makeOutfit } = useMakeOutfit()
  const navigate = useNavigate()
  const { mutate: save } = useMutation(saveItemsMutation)
  const { data: worn } = useSuspenseQuery(wornQuery)
  const today = dayOn(useNow())
  const lastWorn = lastWornOn(item.id, worn)
  const isOpen = item.wardrobeId === chosen.id
  const wardrobe = wardrobes.length > 1 && wardrobes.find(({ id }) => id === item.wardrobeId)

  const suitUpWithItem = () =>
    makeOutfit(({ plan, conditions }) => {
      const next = suitUpWith(item, plan, conditions, Math.random())
      if (hasOutfit(next.answer)) void navigate({ to: '/' })

      return { ...next, message: messageAround(item, plan.occasion, next, conditions.weather) }
    })

  return (
    <>
      <BackLink to="/wardrobe">{copy.nav.wardrobe}</BackLink>
      <ItemDetails
        item={item}
        place={wardrobe ? { name: wardrobe.name, isOpen } : undefined}
        lastWorn={lastWorn && namePastDay(lastWorn, today)}
        onSuitUp={isOpen && item.status === 'clean' ? suitUpWithItem : undefined}
        onStatusChange={(status) => save({ items: [{ ...item, status }] })}
        onGraphicChange={(hasGraphic) => save({ items: [withGraphic(item, hasGraphic)] })}
      />
    </>
  )
}
